(function(){
  "use strict";

  const form = document.getElementById('signupForm');
  if(!form) return;

  const nameEl = document.getElementById('signupName');
  const emailEl = document.getElementById('signupEmail');
  const msgEl = document.getElementById('signupMsg');
  const btnEl = document.getElementById('signupBtn');

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function setMsg(text, kind){
    msgEl.textContent = text;
    msgEl.className = 'signup-msg' + (kind ? ' ' + kind : '');
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = nameEl.value.trim();
    const email = emailEl.value.trim();

    if(!name){ setMsg('Add your name first.', 'err'); nameEl.focus(); return; }
    if(!EMAIL_RE.test(email)){ setMsg('That email doesn\u2019t look right.', 'err'); emailEl.focus(); return; }

    const cfg = window.ANVIL_GITHUB || {};
    if(!cfg.token || cfg.token.indexOf('__') === 0){
      setMsg('Signup isn\u2019t wired up on this deploy yet — see README.md.', 'err');
      return;
    }

    btnEl.disabled = true;
    const originalLabel = btnEl.textContent;
    btnEl.textContent = 'Sending…';
    setMsg('', '');

    try{
      const res = await fetch(`https://api.github.com/repos/${cfg.owner}/${cfg.repo}/issues`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${cfg.token}`,
          'Accept': 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: `Signup: ${name}`,
          body: `**Name:** ${name}\n**Email:** ${email}\n**Submitted:** ${new Date().toISOString()}`,
          labels: ['signup'],
        }),
      });

      if(!res.ok){
        throw new Error('GitHub API responded with ' + res.status);
      }

      setMsg('You\u2019re on the list. Welcome to the workshop.', 'ok');
      form.reset();
    }catch(err){
      setMsg('Couldn\u2019t save that — check your connection and try again.', 'err');
    }finally{
      btnEl.disabled = false;
      btnEl.textContent = originalLabel;
    }
  });
})();
