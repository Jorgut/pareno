import {bindBilingualWorker} from '../generated-worker/bilingual-worker-core-v010.mjs';
import {bindMultilingualWorker} from '../generated-worker/multilingual-zh-v011.mjs';
export default defineBackground(()=>{bindBilingualWorker();bindMultilingualWorker()});
