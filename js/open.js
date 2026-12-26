// Decodes the story files and runs them.
function openStory(s) { const b = Uint8Array.from(atob(s.replace(/\s/g, '')), (c, i) => c.charCodeAt(0) ^ ((i * 7 + 90) & 255)); const e = document.createElement('script'); e.textContent = new TextDecoder().decode(b); document.head.append(e); e.remove(); }
