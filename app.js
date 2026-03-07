// Sample phone directory data
const contacts = [
  { id: 1,  name: "Alice Johnson",    phone: "+1 (555) 234-5678", email: "alice.johnson@email.com" },
  { id: 2,  name: "Bob Martinez",     phone: "+1 (555) 876-5432", email: "bob.martinez@email.com" },
  { id: 3,  name: "Carol White",      phone: "+1 (555) 345-6789", email: "carol.white@email.com" },
  { id: 4,  name: "David Lee",        phone: "+1 (555) 456-7890", email: "david.lee@email.com" },
  { id: 5,  name: "Eva Nguyen",       phone: "+1 (555) 567-8901", email: "eva.nguyen@email.com" },
  { id: 6,  name: "Frank Brown",      phone: "+1 (555) 678-9012", email: "frank.brown@email.com" },
  { id: 7,  name: "Grace Kim",        phone: "+1 (555) 789-0123", email: "grace.kim@email.com" },
  { id: 8,  name: "Henry Davis",      phone: "+1 (555) 890-1234", email: "henry.davis@email.com" },
  { id: 9,  name: "Iris Patel",       phone: "+1 (555) 901-2345", email: "iris.patel@email.com" },
  { id: 10, name: "Jack Wilson",      phone: "+1 (555) 012-3456", email: "jack.wilson@email.com" },
  { id: 11, name: "Karen Thompson",   phone: "+1 (555) 111-2222", email: "karen.thompson@email.com" },
  { id: 12, name: "Liam Garcia",      phone: "+1 (555) 222-3333", email: "liam.garcia@email.com" },
  { id: 13, name: "Mia Anderson",     phone: "+1 (555) 333-4444", email: "mia.anderson@email.com" },
  { id: 14, name: "Noah Robinson",    phone: "+1 (555) 444-5555", email: "noah.robinson@email.com" },
  { id: 15, name: "Olivia Harris",    phone: "+1 (555) 555-6666", email: "olivia.harris@email.com" },
  { id: 16, name: "Paul Clark",       phone: "+1 (555) 666-7777", email: "paul.clark@email.com" },
  { id: 17, name: "Quinn Lewis",      phone: "+1 (555) 777-8888", email: "quinn.lewis@email.com" },
  { id: 18, name: "Rachel Walker",    phone: "+1 (555) 888-9999", email: "rachel.walker@email.com" },
  { id: 19, name: "Sam Hall",         phone: "+1 (555) 999-0000", email: "sam.hall@email.com" },
  { id: 20, name: "Tina Young",       phone: "+1 (555) 100-2000", email: "tina.young@email.com" },
];

// Generate a consistent avatar color from a name
const AVATAR_COLORS = [
  "#e94560", "#0f3460", "#533483", "#2b9348",
  "#e07c00", "#0077b6", "#c77dff", "#f4a261",
];

function avatarColor(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function initials(name) {
  return name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("");
}

// Escape special regex characters in user input
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Wrap matched substring with <mark>
function highlight(text, query) {
  if (!query) return text;
  const re = new RegExp(`(${escapeRegex(query)})`, "gi");
  return text.replace(re, "<mark>$1</mark>");
}

// DOM references
const searchInput = document.getElementById("searchInput");
const clearBtn = document.getElementById("clearBtn");
const directoryList = document.getElementById("directoryList");
const noResults = document.getElementById("noResults");
const resultsCount = document.getElementById("resultsCount");
const filterRadios = document.querySelectorAll('input[name="filter"]');

function getFilter() {
  return [...filterRadios].find((r) => r.checked).value;
}

function render(query) {
  const filter = getFilter();
  const q = query.trim();
  const re = q ? new RegExp(escapeRegex(q), "i") : null;

  const results = contacts.filter((c) => {
    if (!re) return true;
    if (filter === "name")  return re.test(c.name);
    if (filter === "phone") return re.test(c.phone);
    if (filter === "email") return re.test(c.email);
    // "all"
    return re.test(c.name) || re.test(c.phone) || re.test(c.email);
  });

  directoryList.innerHTML = "";

  if (results.length === 0) {
    noResults.classList.remove("hidden");
    resultsCount.textContent = "";
  } else {
    noResults.classList.add("hidden");
    resultsCount.textContent = `Showing ${results.length} of ${contacts.length} contact${contacts.length !== 1 ? "s" : ""}`;

    results.forEach((c) => {
      const li = document.createElement("li");

      const hl = (text) => q ? highlight(text, q) : text;

      li.innerHTML = `
        <div class="avatar" style="background:${avatarColor(c.name)}">${initials(c.name)}</div>
        <div class="contact-info">
          <div class="name">${hl(c.name)}</div>
          <div class="phone">${hl(c.phone)}</div>
          <div class="email">${hl(c.email)}</div>
        </div>
      `;
      directoryList.appendChild(li);
    });
  }
}

// Event listeners
searchInput.addEventListener("input", () => render(searchInput.value));

clearBtn.addEventListener("click", () => {
  searchInput.value = "";
  searchInput.focus();
  render("");
});

filterRadios.forEach((r) => r.addEventListener("change", () => render(searchInput.value)));

// Initial render
render("");
