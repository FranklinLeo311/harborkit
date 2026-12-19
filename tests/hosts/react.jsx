import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Button, Dialog, Input, NumberInput, Select, Switch, Tab, Tabs } from 'harborkit/react';
function App() {
  const [name, setName] = useState('Ada'), [roast, setRoast] = useState('Dark'), [kilos, setKilos] = useState(5), [on, setOn] = useState(false), [open, setOpen] = useState(false), [tab, setTab] = useState('b');
  return <><Input label="Name" value={name} onInput={v => setName(v.toUpperCase())} /><Select label="Roast" options={['Light', 'Medium', 'Dark']} value={roast} onChange={setRoast} /><NumberInput label="Kilos" value={kilos} max={9} onChange={setKilos} /><Switch label="Rush" checked={on} onChange={setOn} />
    <Button onClick={() => setOpen(true)}>Open</Button><Dialog open={open} heading="Hello" onClose={() => setOpen(false)}>Inside</Dialog><Tabs value={tab} onChange={setTab}><Tab label="One" name="a">First</Tab><Tab label="Two" name="b">Second</Tab></Tabs><p id="state">{[name, roast, kilos, on, open, tab].join(', ')}</p></>;
}
createRoot(document.getElementById('app')).render(<App />);
