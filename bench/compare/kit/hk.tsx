import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { Button, Card, DateInput, Form, Input, NumberInput, Segmented, Select, Switch, Tag } from '../../../dist/ui/react.js';
import { ORIGINS, done, lines } from './shared';
function App() {
  return <div style={{ padding: 24, display: 'grid', gap: 16 }}>
    <Card heading="New order">
      <Form columns={2}>
        <Input name="name" label="Customer" defaultValue="Ada Okafor" required />
        <Select name="origin" label="Coffee" options={ORIGINS} defaultValue="Kenya AA" />
        <NumberInput name="kilos" label="Kilos" min={1} defaultValue={12} />
        <DateInput name="due" label="Deliver by" />
        <Segmented name="grind" label="Grind" options={['Whole bean', 'Filter', 'Espresso']} defaultValue="Filter" />
        <Switch name="rush" label="Rush" />
      </Form>
      <Button slot="footer">Place order</Button>
    </Card>
    {lines.map(l => <div key={l.id} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <Input defaultValue={l.name} aria-label="Lot" /><Select options={ORIGINS} defaultValue={l.origin} aria-label="Origin" />
      <NumberInput defaultValue={l.kilos} aria-label="Kilos" /><Switch defaultChecked={l.rush} aria-label="Rush" /><Tag>{l.origin}</Tag><Button variant="outline">Remove</Button>
    </div>)}
  </div>;
}
const t = performance.now(); flushSync(() => createRoot(document.getElementById('root')!).render(<App />)); done(t);
