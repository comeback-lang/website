// Applies the reader's answer to "Do you already know Go?" before a learning page is drawn,
// so that a page never shows Go to a reader who said no, nor hides it after a flash. The
// answer stays in this browser and is sent nowhere: "yes", "no", or "unset" until the reader
// answers. learn.js asks the question and keeps the answer.
try {
  const answer = localStorage.getItem('cb-learn-go');
  document.documentElement.dataset.go = answer === 'yes' || answer === 'no' ? answer : 'unset';
} catch {
  document.documentElement.dataset.go = 'unset';
}
