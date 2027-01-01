import React, { Component, useEffect } from "react";

import { Link, useLocation } from "react-router-dom";

export function RouteNavigation() {
  const { pathname } = useLocation();

  useEffect(() => {
    const pageNames = {
      "/": "Home",
      "/search": "Search",
      "/watchlist": "Watchlist",
      "/watched": "Watched",
    };

    const page =
      pageNames[pathname] ||
      (pathname.startsWith("/movie/")
        ? "Movie details"
        : pathname.startsWith("/tv/")
          ? "Series details"
          : "Page not found");

    document.title = `${page} | Trcker`;

    window.scrollTo({
      top: 0,
      behavior: "instant",
    });
  }, [pathname]);

  return null;
}

export function NotFound() {
  return (
    <section className="app-state">
      <span className="state-code">404</span>

      <h1>Page not found</h1>

      <p className="muted">This page does not exist or may have been moved.</p>

      <Link className="state-action" to="/">
        Back to Home
      </Link>
    </section>
  );
}

class PageErrorBoundary extends Component {
  constructor(props) {
    super(props);

    this.state = {
      hasError: false,
    };
  }

  static getDerivedStateFromError() {
    return {
      hasError: true,
    };
  }

  componentDidCatch(error, info) {
    console.error("Trcker rendering error:", error, info);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <section className="app-state app-state-error" role="alert">
        <h2>Something went wrong</h2>

        <p className="muted">
          This page could not be displayed. Try loading it again.
        </p>

        <button
          type="button"
          onClick={() =>
            this.setState({
              hasError: false,
            })
          }
        >
          Try again
        </button>

        <Link className="state-action" to="/">
          Back to Home
        </Link>
      </section>
    );
  }
}

export function RouteErrorBoundary({ children }) {
  const { pathname } = useLocation();

  return <PageErrorBoundary key={pathname}>{children}</PageErrorBoundary>;
}

export function DetailBackLink() {
  const location = useLocation();

  const from = location.state?.from;

  let destination = "/";
  let label = "Home";

  if (typeof from === "string") {
    if (from === "/search" || from.startsWith("/search?")) {
      destination = from;
      label = "Search results";
    } else if (from === "/watchlist") {
      destination = from;
      label = "Watchlist";
    } else if (from === "/watched") {
      destination = from;
      label = "Watched";
    }
  }

  return (
    <Link className="back-link detail-back-link" to={destination}>
      <span aria-hidden="true">←</span>
      Back to {label}
    </Link>
  );
}