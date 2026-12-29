import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom';
import './style.css';
function Home() {
 const [health, setHealth] = useState(null);
 const [error, setError] = useState(false);
 useEffect(() => { const controller = new AbortController(); fetch('/api/v1/health', { signal: controller.signal }).then(r => { if (!r.ok) throw Error('API unavailable'); return r.json(); }).then(r => setHealth(r.data)).catch(e => { if (e.name !== 'AbortError') setError(true); }); return () => controller.abort(); }, []);
 return <><p className="eyebrow">YOUR PERSONAL CINEMA</p><h1>Find your next great watch.</h1><p className="muted">Discover movies, track series and keep your watchlist organized.</p><section className="panel"><h2>System status</h2><p>API: {error ? 'Unavailable' : health?.server ?? 'Connecting…'}</p><p>Database: {health?.database ?? 'Not checked'}</p></section><section className="panel"><h2>Trending movies & series</h2><p className="muted">TMDB integration is the next milestone.</p></section></>;
}
function Placeholder({title}) { return <><h1>{title}</h1><section className="panel"><p className="muted">Personal library integration is not implemented yet.</p></section></>; }
function App() { return <><header><div className="nav"><NavLink to="/" className="brand">WATCH<span>LIST</span></NavLink><nav>{[['/','Home'],['/watchlist','Watchlist'],['/watched','Watched']].map(([to,label]) => <NavLink key={to} to={to} end>{label}</NavLink>)}</nav></div></header><main><Routes><Route path="/" element={<Home/>}/><Route path="/watchlist" element={<Placeholder title="Watchlist"/>}/><Route path="/watched" element={<Placeholder title="Watched"/>}/><Route path="*" element={<Placeholder title="Page not found"/>}/></Routes></main></>; }
createRoot(document.getElementById('root')).render(<BrowserRouter><App/></BrowserRouter>);
