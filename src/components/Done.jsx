// The "well done" card with stars at the end of a song.
export function Done({ stars, message, detail, onAgain, onMore, moreLabel = 'More songs' }) {
  return (
    <div className="done">
      <div className="stars">{'★'.repeat(stars)}<span className="off">{'★'.repeat(3 - stars)}</span></div>
      <h2>{message}</h2>
      <p className="hint">{detail}</p>
      <div className="row" style={{ justifyContent: 'center' }}>
        <button className="pri" type="button" onClick={onAgain}>Play again</button>
        <button type="button" onClick={onMore}>{moreLabel}</button>
      </div>
    </div>
  );
}
