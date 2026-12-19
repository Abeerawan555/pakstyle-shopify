export default function SizeGuide() {
  return <div className="guide">
    <h2>Size guide</h2>
    <p>Use these approximate body measurements as a starting point. Garment measurements and fits vary by style.</p>
    <table>
      <thead><tr><th>Size</th><th>Chest (in)</th><th>Waist (in)</th></tr></thead>
      <tbody>{[['S', '36–38', '28–30'], ['M', '38–40', '31–33'], ['L', '40–42', '34–36'], ['XL', '42–44', '37–39']]
        .map(([size, chest, waist]) => <tr key={size}><th>{size}</th><td>{chest}</td><td>{waist}</td></tr>)}</tbody>
    </table>
    <p>Measure around the fullest part of your chest and your natural waist, keeping the tape level.</p>
  </div>;
}
