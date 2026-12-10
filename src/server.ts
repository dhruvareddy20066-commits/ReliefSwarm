import { createApp } from './app.js';
import { createDeps } from './services.js';
const { app, tick } = createApp(createDeps());
const loop = (): void => {
  tick()
    .catch((e: unknown) => console.error(e))
    .finally(() => setTimeout(loop, 3000));
};
app.listen(Number(process.env.PORT) || 8080, '0.0.0.0', loop);
