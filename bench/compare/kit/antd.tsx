import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { Button, Card, DatePicker, Form, Input, InputNumber, Segmented, Select, Switch, Tag } from 'antd';
import { ORIGINS, done, lines } from './shared';
const opts = ORIGINS.map(x => ({ value: x, label: x }));
function App() {
  return <div style={{ padding: 24, display: 'grid', gap: 16 }}>
    <Card title="New order" actions={[<Button type="primary" key="p">Place order</Button>]}>
      <Form layout="vertical" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 16 }} initialValues={{ name: 'Ada Okafor', origin: 'Kenya AA', kilos: 12, grind: 'Filter' }}>
        <Form.Item name="name" label="Customer" rules={[{ required: true }]}><Input /></Form.Item>
        <Form.Item name="origin" label="Coffee"><Select options={opts} /></Form.Item>
        <Form.Item name="kilos" label="Kilos"><InputNumber min={1} style={{ width: '100%' }} /></Form.Item>
        <Form.Item name="due" label="Deliver by"><DatePicker style={{ width: '100%' }} /></Form.Item>
        <Form.Item name="grind" label="Grind"><Segmented options={['Whole bean', 'Filter', 'Espresso']} /></Form.Item>
        <Form.Item name="rush" label="Rush" valuePropName="checked"><Switch /></Form.Item>
      </Form>
    </Card>
    {lines.map(l => <div key={l.id} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <Input defaultValue={l.name} aria-label="Lot" style={{ width: 200 }} /><Select options={opts} defaultValue={l.origin} aria-label="Origin" style={{ width: 180 }} />
      <InputNumber defaultValue={l.kilos} aria-label="Kilos" /><Switch defaultChecked={l.rush} aria-label="Rush" /><Tag>{l.origin}</Tag><Button>Remove</Button>
    </div>)}
  </div>;
}
const t = performance.now(); flushSync(() => createRoot(document.getElementById('root')!).render(<App />)); done(t);
