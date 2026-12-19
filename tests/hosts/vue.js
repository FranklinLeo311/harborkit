import { createApp } from 'vue/dist/vue.esm-bundler.js';
import 'harborkit';
const app = createApp({ data: () => ({ name: 'Ada', roast: 'Dark', roasts: ['Light', 'Medium', 'Dark'], on: false }), template: `<hk-input label="Name" :value="name" @input="name = $event.detail"></hk-input><hk-select label="Roast" :options="roasts" :value="roast" @change="roast = $event.detail"></hk-select><hk-switch label="Rush" :checked="on" @change="on = $event.detail"></hk-switch><p id="state">{{ name }}, {{ roast }}, {{ on }}</p>` });
app.config.compilerOptions.isCustomElement = t => t.startsWith('hk-'); app.mount('#app');
