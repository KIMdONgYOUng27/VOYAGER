import {restoreSession,startSessionAutosave} from './session';
import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App';
import './style.css';
import './functional.css';
const host=document.getElementById('root')!;host.textContent='이전 작업 불러오는 중…';
void restoreSession().finally(()=>{startSessionAutosave();createRoot(host).render(<React.StrictMode><App/></React.StrictMode>);});
