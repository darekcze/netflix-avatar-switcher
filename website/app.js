const source = "https://update.greasyfork.org/scripts/568836/Bring%20Back%20Netflix%20Icons.user.js";
const state = { items: [], group: null };
const normal = value => value.toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const parse = (text, name) => { const start = text.indexOf(`const ${name} = `); const raw = text.slice(start + `const ${name} = `.length, text.indexOf(";", start)); return JSON.parse(raw.replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/([,{]\s*)(name|key):/g, '$1"$2":').replace(/,\s*([}\]])/g, "$1")); };
function filtered(){const q=normal(document.querySelector('#search').value);return state.items.filter(x=>(!state.group||x.group===state.group)&&normal(`${x.name} ${x.group}`).includes(q));}
function render() {
  const all = filtered();
  const root = document.querySelector("#results");
  document.querySelector("#status").textContent = state.group
    ? `${state.group} · ${all.length} avatars`
    : `Showing ${Math.min(all.length, 150)} of ${all.length} matching avatars`;

  if (all.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "No matching avatars.";
    root.replaceChildren(empty);
    return;
  }

  const cards = all.slice(0, 150).map(({ name, group }) => {
    const card = document.createElement("article");
    const title = document.createElement("strong");
    const collection = document.createElement("small");
    title.textContent = name;
    collection.textContent = group;
    card.append(title, collection);
    return card;
  });
  root.replaceChildren(...cards);
}

function renderGroups() {
  const counts = new Map();
  state.items.forEach(({ group }) => counts.set(group, (counts.get(group) || 0) + 1));
  const entries = [...counts].sort(([first], [second]) => first.localeCompare(second));
  const buttons = entries.map(([name, count]) => {
    const button = document.createElement("button");
    const title = document.createElement("b");
    const total = document.createElement("span");
    title.textContent = name;
    total.textContent = `${count} avatars`;
    button.append(title, total);
    button.onclick = () => {
      state.group = state.group === name ? null : name;
      render();
    };
    return button;
  });
  document.querySelector("#group-list").replaceChildren(...buttons);
  document.querySelector("#groups").textContent = entries.length;
}
fetch(source).then(r=>r.text()).then(raw=>{const db=parse(raw,'ICON_DATABASE');state.items=Object.entries(db).flatMap(([group,items])=>items.map(item=>({...item,group})));document.querySelector('#total').textContent=state.items.length.toLocaleString();renderGroups();render()}).catch(()=>document.querySelector('#status').textContent='The public catalog is temporarily unavailable.');
document.querySelector('#search').addEventListener('input',render);
