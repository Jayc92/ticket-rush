import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitLab Pages note:
// A relative base ('./') makes the built assets load correctly whether the
// site is served from a domain root or from a project subpath like
// https://<group>.gitlab.io/<project>/. If you later add client-side routing
// or need absolute URLs, change `base` to '/<project>/' (see README.md).
export default defineConfig({
  base: './',
  plugins: [react()],
});
