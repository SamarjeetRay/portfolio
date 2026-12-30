const theme = document.querySelector('#theme');
const root = document.documentElement;
theme.setAttribute('aria-pressed', root.classList.contains('dark'));
theme.addEventListener('click', () => {
  const dark = root.classList.toggle('dark');
  theme.setAttribute('aria-pressed', dark);
  try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch {}
});

const form = document.querySelector('#enquiry');
const fields = form.elements;
function updateForm() {
  const call = fields.kind.value === 'call';
  document.querySelector('#time').hidden = !call;
  document.querySelector('#company').hidden = call;
  document.querySelector('#prompt').textContent = call ? 'Purpose of call (optional)' : 'Message';
  fields.message.required = !call;
  fields.message.setCustomValidity('');
}
form.addEventListener('change', event => {
  if (event.target.name === 'kind') updateForm();
});
window.addEventListener('pageshow', updateForm);
fields.message.addEventListener('input', () => fields.message.setCustomValidity(''));
form.addEventListener('submit', event => {
  event.preventDefault();
  const call = fields.kind.value === 'call';
  const message = fields.message.value.trim();
  if (!call && !message) {
    fields.message.setCustomValidity('Please enter a message.');
    fields.message.reportValidity();
    return;
  }
  const name = fields.person.value.trim();
  const company = fields.company.value.trim();
  const from = name + (!call && company ? ' (' + company + ')' : '');
  const body = call
    ? ['Hi Samarjeet,', 'I would like to schedule a call.', message, 'Preferred time: ' + (fields.time.value.trim() || 'Flexible')].filter(Boolean).join('\n')
    : message;
  const draft = new URL('https://mail.google.com/mail/');
  draft.search = new URLSearchParams({
    view: 'cm', to: 'samarjeetkumarray01@gmail.com',
    su: (call ? 'Call request from ' : 'Portfolio enquiry from ') + from,
    body: body + '\n\n' + from + '\n' + fields.email.value.trim()
  });
  window.open(draft.href, '_blank', 'noopener,noreferrer');
});

form.hidden = false;

const copy = document.querySelector('#copy');
copy.addEventListener('click', async () => {
  const url = document.querySelector('link[rel=canonical]').href;
  try {
    await navigator.clipboard.writeText(url);
    copy.textContent = 'Link copied';
  } catch {
    window.prompt('Copy this portfolio link', url);
  }
});

const locationClock = document.querySelector('#local');
const indiaTime = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata', hourCycle: 'h23', hour: '2-digit', minute: '2-digit'
});
function showTime() {
  if (!document.hidden) locationClock.textContent = indiaTime.format(new Date()) + ' IST';
}
showTime();
setInterval(showTime, 15000);
document.addEventListener('visibilitychange', showTime);

// Without JavaScript the same four projects read as a normal document.
const choices = document.querySelector('#choices');
const panels = Array.from(document.querySelectorAll('.stage article'));
const tabs = panels.map((panel, i) => {
  const tab = document.createElement('button');
  tab.id = 'select-' + panel.id;
  tab.setAttribute('role','tab');
  tab.setAttribute('aria-controls', panel.id);
  panel.setAttribute('role','tabpanel');
  panel.setAttribute('aria-labelledby',tab.id);
  panel.tabIndex = 0;
  const label = document.createElement('span');
  const title = document.createElement('strong');
  title.textContent = panel.querySelector('h3').textContent;
  const description = document.createElement('small');
  description.textContent = panel.dataset.task;
  label.append(title,description);
  tab.append(label, document.querySelector('.intro .cta svg').cloneNode(true));
  tab.addEventListener('click', () => activate(i));
  tab.addEventListener('keydown', event => {
    const count = panels.length;
    const targets = {
      ArrowLeft:(i+count-1)%count, ArrowUp:(i+count-1)%count,
      ArrowRight:(i+1)%count, ArrowDown:(i+1)%count, Home:0, End:count-1
    };
    if (!Object.hasOwn(targets,event.key)) return;
    event.preventDefault();
    const next = targets[event.key];
    activate(next);
    tabs[next].focus();
  });
  choices.append(tab);
  return tab;
});
function activate(index) {
  tabs.forEach((tab,i) => {
    const current = i === index;
    tab.tabIndex = current ? 0 : -1;
    tab.setAttribute('aria-selected',String(current));
    panels[i].hidden = !current;
  });
}
choices.setAttribute('role','tablist');
choices.setAttribute('aria-label','Choose a project');
const vertical = matchMedia('(min-width: 811px)');
function orientation() {
  choices.setAttribute('aria-orientation',vertical.matches ? 'vertical' : 'horizontal');
}
vertical.addEventListener('change',orientation);
orientation();
activate(0);
choices.hidden = false;
