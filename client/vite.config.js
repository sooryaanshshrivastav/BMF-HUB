import {defineConfig} from 'vite';import react from '@vitejs/plugin-react';
const apiTarget=process.env.API_PROXY||'http://localhost:4000';
export default defineConfig({plugins:[react()],server:{proxy:{'/api':apiTarget,'/uploads':apiTarget,'/socket.io':{target:apiTarget,ws:true}}}});
