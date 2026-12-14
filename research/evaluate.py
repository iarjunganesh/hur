"""Compare HuR's keyword baseline and a pinned CPU embedding model."""

import argparse
import hashlib
import json
import platform
import subprocess
import unicodedata
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
SEED = ROOT / "public" / "data" / "seed.json"
SMOKE = ROOT / "huggingface" / "dataset" / "evaluation.json"
HELD_OUT = HERE / "held-out.json"
MODEL = "intfloat/multilingual-e5-small"
MODEL_REVISION = "614241f622f53c4eeff9890bdc4f31cfecc418b3"
LANGUAGES = ("en", "sv")
TOP_K = 3


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def normalize_query(query):
    return unicodedata.normalize("NFC", " ".join(query.split()).casefold())


def validate_cases(cases, policies, smoke):
    known_policies = {policy["id"]: policy["language"] for policy in policies}
    seen_queries = {normalize_query(case["query"]) for case in smoke}
    seen_ids = set()
    if not isinstance(cases, list) or not cases:
        raise ValueError("The held-out set must be a non-empty list.")
    for case in cases:
        if not isinstance(case, dict) or set(case) != {"id", "language", "query", "expected"}:
            raise ValueError("A held-out case must have an ID, language, query and expected result.")
        case_id, query = case["id"], case["query"]
        language, expected = case["language"], case["expected"]
        if not isinstance(case_id, str) or not case_id or case_id in seen_ids:
            raise ValueError(f"Invalid or duplicate case ID: {case_id!r}")
        if not isinstance(query, str) or not query.strip() or len(query) > 250:
            raise ValueError(f"Invalid query for {case_id}.")
        query_key = normalize_query(query)
        if query_key in seen_queries:
            raise ValueError(f"Query overlaps the smoke set or another held-out case: {case_id}")
        if language not in LANGUAGES or (
            expected is not None
            and (not isinstance(expected, str) or known_policies.get(expected) != language)
        ):
            raise ValueError(f"Invalid language or expected policy for {case_id}.")
        seen_ids.add(case_id)
        seen_queries.add(query_key)


def keyword_rankings(queries):
    result = subprocess.run(
        ["node", str(HERE / "keyword.ts")],
        cwd=ROOT,
        input=json.dumps(queries, ensure_ascii=False),
        capture_output=True,
        encoding="utf-8",
        check=True,
    )
    return json.loads(result.stdout)


def embedding_rankings(queries, policies, offline):
    import torch
    import transformers
    from transformers import AutoModel, AutoTokenizer

    options = {
        "revision": MODEL_REVISION,
        "local_files_only": offline,
        "token": False,
        "trust_remote_code": False,
    }
    tokenizer = AutoTokenizer.from_pretrained(MODEL, **options)
    model = AutoModel.from_pretrained(MODEL, use_safetensors=True, dtype=torch.float32, **options)
    model.eval()
    torch.set_num_threads(1)

    @torch.inference_mode()
    def encode(texts):
        batches = []
        for start in range(0, len(texts), 8):
            batch = tokenizer(texts[start:start + 8], padding=True, truncation=True, max_length=512, return_tensors="pt")
            output = model(**batch).last_hidden_state
            mask = batch["attention_mask"].unsqueeze(-1)
            pooled = (output * mask).sum(dim=1) / mask.sum(dim=1)
            batches.append(torch.nn.functional.normalize(pooled, p=2, dim=1))
        return torch.cat(batches)

    document_vectors = encode([f"passage: {policy['title']} {policy['text']}" for policy in policies])
    query_vectors = encode([f"query: {query}" for query in queries])
    rankings = []
    for scores in (query_vectors @ document_vectors.T).tolist():
        indices = sorted(range(len(policies)), key=lambda index: -scores[index])[:TOP_K]
        rankings.append([policies[index]["id"] for index in indices])
    return rankings, {
        "model": MODEL,
        "revision": MODEL_REVISION,
        "device": "cpu",
        "dtype": "float32",
        "torch": torch.__version__,
        "transformers": transformers.__version__,
    }


def summarize(rows, method):
    answerable = [row for row in rows if row["expected"] is not None]
    unanswerable = [row for row in rows if row["expected"] is None]

    def fraction(numerator, denominator):
        return {"numerator": numerator, "denominator": denominator, "rate": numerator / denominator if denominator else None}

    return {
        "expected_top_1": fraction(
            sum(row[method][:1] == [row["expected"]] for row in answerable), len(answerable)
        ),
        "expected_in_top_3": fraction(
            sum(row["expected"] in row[method][:TOP_K] for row in answerable), len(answerable)
        ),
        "no_result_on_unanswerable": fraction(
            sum(not row[method] for row in unanswerable), len(unanswerable)
        ),
    }


def evaluate(keyword_only, offline):
    policies = read_json(SEED)["policies"]
    cases = read_json(HELD_OUT)
    validate_cases(cases, policies, read_json(SMOKE))
    queries = [case["query"] for case in cases]
    rankings = {"keyword": keyword_rankings(queries)}
    embedding = None
    if not keyword_only:
        rankings["embedding"], embedding = embedding_rankings(queries, policies, offline)
    rows = []
    for case, *results in zip(cases, *rankings.values(), strict=True):
        labels = dict(zip(rankings, results, strict=True))
        rows.append({"id": case["id"], "language": case["language"], "expected": case["expected"], **labels})
    groups = {"all": rows, **{lang: [row for row in rows if row["language"] == lang] for lang in LANGUAGES}}
    return {
        "protocol": 1,
        "held_out_sha256": hashlib.sha256(HELD_OUT.read_bytes()).hexdigest(),
        "policies_sha256": hashlib.sha256(
            json.dumps(policies, ensure_ascii=False, sort_keys=True).encode("utf-8")
        ).hexdigest(),
        "python": platform.python_version(),
        "embedding": embedding,
        "metrics": {method: {name: summarize(group, method) for name, group in groups.items()} for method in rankings},
        "cases": rows,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--keyword-only", action="store_true", help="Skip the embedding model.")
    parser.add_argument("--offline", action="store_true", help="Load model files from the local cache only.")
    parser.add_argument("--output", type=Path, help="Write the JSON report to this file.")
    args = parser.parse_args()
    report = json.dumps(evaluate(args.keyword_only, args.offline), indent=2) + "\n"
    if args.output:
        args.output.write_text(report, encoding="utf-8", newline="\n")
    else:
        print(report, end="")


if __name__ == "__main__":
    main()
