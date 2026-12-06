const aboutTitle = document.getElementById('about-title');
    let rotated = false;

    if (aboutTitle) {
      aboutTitle.addEventListener('click', function() {
        rotated = !rotated;
        const letters = this.textContent.split('');
        this.innerHTML = letters.map((letter, index) => {
          if (letter === ' ') return '&nbsp;';
          const delay = index * 0.03;
          return `<span style="display:inline-block;transition:transform 0.6s ease ${delay}s;transform:rotate(${rotated ? 180 : 0}deg);">${letter}</span>`;
        }).join('');
      });
    }
