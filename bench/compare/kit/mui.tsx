import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { Button, Card, CardActions, CardContent, CardHeader, Chip, FormControlLabel, MenuItem, Switch, TextField, ToggleButton, ToggleButtonGroup } from '@mui/material';
import { ORIGINS, done, lines } from './shared';
function App() {
  return <div style={{ padding: 24, display: 'grid', gap: 16 }}>
    <Card><CardHeader title="New order" /><CardContent sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
      <TextField name="name" label="Customer" defaultValue="Ada Okafor" required />
      <TextField select name="origin" label="Coffee" defaultValue="Kenya AA">{ORIGINS.map(x => <MenuItem key={x} value={x}>{x}</MenuItem>)}</TextField>
      <TextField type="number" name="kilos" label="Kilos" defaultValue={12} />
      <TextField type="date" name="due" label="Deliver by" slotProps={{ inputLabel: { shrink: true } }} />
      <ToggleButtonGroup exclusive value="Filter">{['Whole bean', 'Filter', 'Espresso'].map(x => <ToggleButton key={x} value={x}>{x}</ToggleButton>)}</ToggleButtonGroup>
      <FormControlLabel control={<Switch name="rush" />} label="Rush" />
    </CardContent><CardActions><Button variant="contained">Place order</Button></CardActions></Card>
    {lines.map(l => <div key={l.id} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <TextField size="small" defaultValue={l.name} slotProps={{ htmlInput: { 'aria-label': 'Lot' } }} />
      <TextField size="small" select defaultValue={l.origin} slotProps={{ htmlInput: { 'aria-label': 'Origin' } }}>{ORIGINS.map(x => <MenuItem key={x} value={x}>{x}</MenuItem>)}</TextField>
      <TextField size="small" type="number" defaultValue={l.kilos} slotProps={{ htmlInput: { 'aria-label': 'Kilos' } }} />
      <Switch defaultChecked={l.rush} slotProps={{ input: { 'aria-label': 'Rush' } }} /><Chip label={l.origin} /><Button variant="outlined">Remove</Button>
    </div>)}
  </div>;
}
const t = performance.now(); flushSync(() => createRoot(document.getElementById('root')!).render(<App />)); done(t);
