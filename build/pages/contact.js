// Newsletter Form
    document.getElementById('newsletterForm').addEventListener('submit', function(e) {
      e.preventDefault();
      const name = document.getElementById('newsletter-name').value.trim();
      const email = document.getElementById('newsletter-email').value.trim();

      const params = new URLSearchParams({ type: 'newsletter', name, email });
      fetch('https://script.google.com/macros/s/AKfycbxOW7UbzYoJh888mfOREAfyPgH2zxU4Uo93clAHD0Cmqt9CIzzIzG0G1Go_wEy2g_ep/exec?' + params.toString(), { mode: 'no-cors' }).catch(() => {});

      const msg = document.getElementById('newsletterMessage');
      msg.textContent = 'Got it — you\'ll be added to the list.';
      msg.className = 'form-message success';
      msg.style.display = 'block';
      this.reset();
    });

    // Contact Form
    document.getElementById('contactForm').addEventListener('submit', function(e) {
      e.preventDefault();
      const name = document.getElementById('name').value;
      const email = document.getElementById('email').value;
      const message = document.getElementById('message').value;
      const subject = encodeURIComponent('Message from ' + name);
      const body = encodeURIComponent(
        'Name: ' + name +
        '\nEmail: ' + email +
        '\n\nMessage:\n' + message
      );
      window.location.href = 'mailto:newell.pdx@gmail.com?subject=' + subject + '&body=' + body;
      const msg = document.getElementById('formMessage');
      msg.textContent = 'Opening your email client...';
      msg.className = 'form-message success';
      msg.style.display = 'block';
      this.reset();
    });

    // Easter egg: Click title to rotate letters 180°
    const contactTitle = document.getElementById('contact-title');
    let rotated = false;

    if (contactTitle) {
      contactTitle.addEventListener('click', function() {
        rotated = !rotated;
        const letters = this.textContent.split('');
        this.innerHTML = letters.map(letter => {
          if (letter === ' ') return '&nbsp;';
          return `<span style="display:inline-block;transition:transform 0.5s;transform:rotate(${rotated ? 180 : 0}deg);">${letter}</span>`;
        }).join('');
      });
    }
