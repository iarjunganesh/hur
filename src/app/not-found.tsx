export default function NotFound() {
  return <div className="error-page">
    <header>
      <a className="brand" href="/">
        <img className="theme-light-only" src="/assets/brand/logo-light.svg" width={95} height={44} alt="HuR home" />
        <img className="theme-dark-only" src="/assets/brand/logo-dark.svg" width={95} height={44} alt="HuR home" />
      </a>
      <span className="tag">PUBLIC SANDBOX · SYNTHETIC DATA</span>
    </header>
    <main id="main">
      <div className="eyebrow">404</div>
      <h1>This page does not exist</h1>
      <p className="muted">The HuR demo has no page at this address.</p>
      <p><a href="/">Return to the workforce intelligence lab</a></p>
    </main>
  </div>;
}
