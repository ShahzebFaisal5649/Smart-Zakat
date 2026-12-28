const PageHero = ({ eyebrow, title, children, maxWidth = 720, actions }) => (
  <section className="page-hero">
    <div className="container" style={{ maxWidth }}>
      {eyebrow && <span className="page-hero-eyebrow">{eyebrow}</span>}
      <h1>{title}</h1>
      {children && <p>{children}</p>}
      {actions && <div className="page-hero-actions">{actions}</div>}
    </div>
  </section>
);

export default PageHero;
