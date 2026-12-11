const STYLE = {
  position: 'fixed', right: '16px', bottom: '16px', zIndex: '2147483647', padding: '12px 14px',
  background: '#202124', color: '#fff', font: '14px/1.4 system-ui, sans-serif', borderRadius: '8px',
  boxShadow: '0 2px 10px rgba(0,0,0,.35)', maxWidth: '300px',
};

function button(label, onClick) {
  const b = document.createElement('button');
  b.textContent = label;
  Object.assign(b.style, { marginRight: '8px', padding: '4px 10px', cursor: 'pointer' });
  b.addEventListener('click', onClick);
  return b;
}

export function showToast({ onYes, onNotNow }) {
  const toast = document.createElement('div');
  Object.assign(toast.style, STYLE);
  const message = document.createElement('p');
  message.textContent = 'Want help editing your resume?';
  message.style.margin = '0 0 8px';
  const close = () => toast.remove();
  toast.append(message, button('Yes', () => onYes(toast, message)), button('Not now', () => { close(); onNotNow(); }));
  document.body.append(toast);
  return { close, setMessage: (text) => { message.textContent = text; } };
}
