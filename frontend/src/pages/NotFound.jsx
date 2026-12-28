import { Link } from 'react-router-dom';

const NotFound = () => (
  <section className="section text-center">
    <div className="container" style={{ maxWidth: 480 }}>
      <h1>Page not found</h1>
      <p style={{ margin: '1rem 0 1.5rem' }}>The page you are looking for does not exist.</p>
      <Link to="/" className="btn btn-primary">Back to home</Link>
    </div>
  </section>
);

export default NotFound;
