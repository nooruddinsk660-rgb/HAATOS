import { Link } from 'react-router-dom';
export default function NotFound() { return <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 p-6 text-center"><p className="font-serif text-5xl font-bold text-forest">404</p><p>We could not find that page.</p><Link to="/" className="btn-green">Back to home</Link></div>; }
