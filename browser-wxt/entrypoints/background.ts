import {bindLearningBroker} from '../learning-runtime/learning-broker.mjs';
export default defineBackground(()=>{bindLearningBroker(chrome)});
