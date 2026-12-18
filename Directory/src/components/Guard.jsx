import { Component } from 'react';

/** If a page breaks, only that page shows a message: header, bar and the rest of the site keep working.
    Without this, React removes everything and leaves an empty black or white screen. */
export default class Guard extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error) { console.error('[Directory] page error', error); }
  // another page (or the same one with other filters) gets a new chance
  componentDidUpdate(before) { if (this.state.error && before.page !== this.props.page) this.setState({ error: null }); }
  render() {
    if (!this.state.error) return this.props.children;
    if (this.props.silent) return null;
    return (
      <div className="empty" role="alert">
        <h3>This page didn’t open</h3>
        <p>Something went wrong on our side. Reload to try again.</p>
        <button className="btn" onClick={() => window.location.reload()}>Reload</button>
      </div>
    );
  }
}
