const theme = document.querySelector('#theme');
const root = document.documentElement;
theme.hidden = false;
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
  document.querySelector('#prompt').textContent = call ? 'What would you like to discuss? (optional)' : 'Tell me about the role or project';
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
    fields.message.setCustomValidity('Add a few details about your role or project.');
    fields.message.reportValidity();
    return;
  }
  const name = fields.person.value.trim();
  const company = fields.company.value.trim();
  const time = fields.time.value.trim();
  const from = name + (!call && company ? ' (' + company + ')' : '');
  const body = call
    ? ['Hi Samarjeet,', 'Could we arrange a call?', message,
       time ? 'I’m available ' + time + '.' : 'I’m flexible on timing.'].filter(Boolean).join('\n')
    : message;
  const draft = new URL('https://mail.google.com/mail/');
  draft.search = new URLSearchParams({
    view: 'cm', to: 'samarjeetkumarray01@gmail.com',
    su: (call ? 'Call request from ' : 'Portfolio message from ') + from,
    body: body + '\n\n' + from + '\n' + fields.email.value.trim()
  });
  window.open(draft.href, '_blank', 'noopener,noreferrer');
});

form.hidden = false;

const portfolioUrl = document.querySelector('link[rel=canonical]').href;
function enableCopy(button, url) {
  const label = button.querySelector('span') || button;
  const original = label.textContent;
  let reset;
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(url);
      label.textContent = 'Copied!';
      clearTimeout(reset);
      reset = setTimeout(() => label.textContent = original, 2000);
    } catch {
      window.prompt(original, url);
    }
  });
}
enableCopy(document.querySelector('#copy'), portfolioUrl);

enableCopy(document.querySelector('#copy-email'), document.querySelector('.email').textContent);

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
  description.textContent = panel.dataset.cue;
  label.append(title,description);
  tab.append(label, document.querySelector('.intro .cta svg').cloneNode(true));
  enableCopy(panel.querySelector('.copy-project'), portfolioUrl + '#' + panel.id);
  tab.addEventListener('click', () => chooseProject(i));
  tab.addEventListener('keydown', event => {
    if (!vertical.matches && ['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    const count = panels.length;
    const targets = {
      ArrowLeft:(i+count-1)%count, ArrowUp:(i+count-1)%count,
      ArrowRight:(i+1)%count, ArrowDown:(i+1)%count, Home:0, End:count-1
    };
    if (!Object.hasOwn(targets,event.key)) return;
    event.preventDefault();
    const next = targets[event.key];
    chooseProject(next);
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
const repositories = document.querySelector('.repositories');
function orientation() {
  const container = document.querySelector(vertical.matches ? '.index' : '.stage');
  container.append(repositories);
  choices.setAttribute('aria-orientation',vertical.matches ? 'vertical' : 'horizontal');
}
vertical.addEventListener('change',orientation);
orientation();
// Push a URL without jumping down to the screenshot when a tab is clicked.
function chooseProject(index) {
  const hash = '#' + panels[index].id;
  if (location.hash !== hash) history.pushState(null, '', hash);
  activate(index);
}
function readProjectLink() {
  const index = panels.findIndex(panel => '#' + panel.id === location.hash);
  if (index >= 0) activate(index);
  if (index >= 0) document.querySelector('#projects').scrollIntoView();
}
choices.hidden = false;
activate(0);
readProjectLink();
window.addEventListener('hashchange', readProjectLink);

// The same ordered list is readable under each case study without JavaScript.
const tour = document.querySelector('#walkthrough');
const previous = tour.querySelector('.previous');
const next = tour.querySelector('.next');
const picture = tour.querySelector('.tour-image');
let steps;
let currentStep;

function showStep(index) {
  currentStep = index;
  const step = steps[index];
  const link = step.querySelector('a');
  picture.href = link.href;
  picture.classList.toggle('payment', link.pathname.endsWith('/split-payment.jpg'));
  picture.querySelector('img').src = link.href;
  tour.querySelector('.tour-text h3').textContent = link.textContent;
  tour.querySelector('.tour-text p').textContent = step.querySelector('span').textContent;
  tour.querySelector('.position').textContent = (index + 1) + ' of ' + steps.length;
  previous.disabled = index === 0;
  next.textContent = index === steps.length - 1 ? 'Done' : 'Next';
}

if (typeof tour.showModal === 'function') {
  panels.forEach(panel => {
    const button = panel.querySelector('.start-tour');
    const list = panel.querySelector('.steps');
    list.hidden = true;
    button.hidden = false;
    button.addEventListener('click', () => {
      steps = list.children;
      tour.querySelector('h2').textContent = panel.querySelector('h3').textContent;
      showStep(0);
      tour.showModal();
    });
  });
  tour.querySelector('.tour-close').addEventListener('click', () => tour.close());
  previous.addEventListener('click', () => showStep(currentStep - 1));
  next.addEventListener('click', () => {
    if (currentStep === steps.length - 1) tour.close();
    else showStep(currentStep + 1);
  });
  tour.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' && currentStep > 0) showStep(currentStep - 1);
    if (event.key === 'ArrowRight' && currentStep < steps.length - 1) showStep(currentStep + 1);
  });
  window.addEventListener('hashchange', () => tour.close());
}
