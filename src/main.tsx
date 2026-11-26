import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import ContractView from './components/ContractView.tsx';
import { labelToMinutes } from './lib/time';
import './index.css';

const params = new URLSearchParams(window.location.search);

// ?now=08:00 fixes the clock so the shared test cases are repeatable (same rule as App.tsx)
function contractNow(): number {
  const fixed = params.get('now');
  const fixedMinutes = fixed ? labelToMinutes(fixed) : null;
  if (fixedMinutes !== null) return fixedMinutes;
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

// ?view=contract opens the Practice #12 shared-contract page; the default page is unchanged
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {params.get('view') === 'contract' ? <ContractView now={contractNow()} /> : <App />}
  </StrictMode>
);
