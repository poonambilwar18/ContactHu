
const API_URL = "http://localhost:8080/api/contacts";

// HTML Elements
const addContactBtn = document.getElementById("addContactBtn");
const contactTable = document.getElementById("contactTable");
const searchInput = document.getElementById("searchInput");
const totalContacts = document.getElementById("totalContacts");
const favoriteCount = document.getElementById("favoriteCount");
const recentContacts = document.getElementById("recentContacts");
const showFavoritesBtn = document.getElementById("showFavoritesBtn");
const showAllBtn = document.getElementById("showAllBtn");
const exportBtn = document.getElementById("exportBtn");

let contacts = [];
let currentFilter = "all";

// Load Contacts
async function loadContacts() {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Unable to load contacts");
        }

        contacts = await response.json();

        updateCount();
        renderContacts();

    } catch (error) {
        console.error("Backend Error:", error);
        alert("Backend se connection nahi ho raha. C++ server check karo.");
    }
}

// Update Dashboard Statistics
function updateCount() {
    totalContacts.textContent = contacts.length;

    const favorites = contacts.filter(contact => contact.favorite);

    favoriteCount.textContent = favorites.length;

    recentContacts.textContent = Math.min(contacts.length, 5);
}

// Render Contacts
function renderContacts() {
    contactTable.innerHTML = "";

    const searchValue = searchInput.value.toLowerCase();

    contacts.forEach(contact => {

        const matchesSearch =
            contact.name.toLowerCase().includes(searchValue) ||
            contact.email.toLowerCase().includes(searchValue) ||
            contact.phone.toLowerCase().includes(searchValue);

        const matchesFilter =
            currentFilter === "all" ||
            (currentFilter === "favorites" && contact.favorite);

        if (!matchesSearch || !matchesFilter) {
            return;
        }

        const row = contactTable.insertRow();

        row.insertCell(0).textContent = contact.name;
        row.insertCell(1).textContent = contact.email;
        row.insertCell(2).textContent = contact.phone;

        // Favorite Button
        const favoriteCell = row.insertCell(3);
        const favoriteBtn = document.createElement("button");

        favoriteBtn.className = "favorite-btn";

        if (contact.favorite) {
            favoriteBtn.classList.add("active");
            favoriteBtn.textContent = "★ Favorite";
        } else {
            favoriteBtn.textContent = "☆ Favorite";
        }

        favoriteBtn.addEventListener("click", async () => {
            await updateContact(contact.id, {
                ...contact,
                favorite: !contact.favorite
            });
        });

        favoriteCell.appendChild(favoriteBtn);

        // Edit and Delete Buttons
        const actionCell = row.insertCell(4);

        actionCell.innerHTML = `
            <button class="edit-btn">Edit</button>
            <button class="delete-btn">Delete</button>
        `;

        actionCell.querySelector(".edit-btn")
            .addEventListener("click", () => editContact(contact));

        actionCell.querySelector(".delete-btn")
            .addEventListener("click", () => deleteContact(contact.id));
    });
}

// Add Contact
addContactBtn.addEventListener("click", async () => {

    const name = prompt("Enter Contact Name:");
    if (!name || !name.trim()) return;

    const email = prompt("Enter Email Address:");
    if (!email || !email.trim()) return;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        alert("Please enter a valid email address.");
        return;
    }

    const phone = prompt("Enter Phone Number:");
    if (!phone || !phone.trim()) return;

    if (!/^\+?[0-9\s-]{7,15}$/.test(phone.trim())) {
        alert("Please enter a valid phone number.");
        return;
    }

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: name.trim(),
                email: email.trim(),
                phone: phone.trim(),
                favorite: false
            })
        });

        if (!response.ok) {
            throw new Error("Contact could not be added");
        }

        await loadContacts();

        alert("Contact Added Successfully!");

    } catch (error) {
        console.error(error);
        alert("Contact add nahi hua.");
    }
});

// Update Contact
async function updateContact(id, updatedContact) {
    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(updatedContact)
        });

        if (!response.ok) {
            throw new Error("Contact could not be updated");
        }

        await loadContacts();

    } catch (error) {
        console.error(error);
        alert("Contact update nahi hua.");
    }
}

// Edit Contact
async function editContact(contact) {

    const name = prompt("Edit Name:", contact.name);
    if (!name || !name.trim()) return;

    const email = prompt("Edit Email:", contact.email);
    if (!email || !email.trim()) return;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        alert("Please enter a valid email address.");
        return;
    }

    const phone = prompt("Edit Phone:", contact.phone);
    if (!phone || !phone.trim()) return;

    if (!/^\+?[0-9\s-]{7,15}$/.test(phone.trim())) {
        alert("Please enter a valid phone number.");
        return;
    }

    await updateContact(contact.id, {
        ...contact,
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim()
    });

    alert("Contact Updated Successfully!");
}

// Delete Contact
async function deleteContact(id) {

    if (!confirm("Are you sure you want to delete this contact?")) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error("Contact could not be deleted");
        }

        await loadContacts();

        alert("Contact Deleted Successfully!");

    } catch (error) {
        console.error(error);
        alert("Contact delete nahi hua.");
    }
}

// Search Contacts
searchInput.addEventListener("input", renderContacts);

// Show Favorites
showFavoritesBtn.addEventListener("click", () => {
    currentFilter = "favorites";
    renderContacts();
});

// Show All Contacts
showAllBtn.addEventListener("click", () => {
    currentFilter = "all";
    searchInput.value = "";
    renderContacts();
});

// Export Contacts to CSV
exportBtn.addEventListener("click", async () => {

    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Unable to export contacts");
        }

        const data = await response.json();

        if (data.length === 0) {
            alert("No contacts available to export!");
            return;
        }

        const headers = ["ID", "Name", "Email", "Phone", "Favorite"];

        const rows = data.map(contact => [
            contact.id,
            contact.name,
            contact.email,
            contact.phone,
            contact.favorite
        ]);

        const csv = [headers, ...rows]
            .map(row => row.map(value =>
                `"${String(value).replace(/"/g, '""')}"`
            ).join(","))
            .join("\n");

        const blob = new Blob([csv], {
            type: "text/csv;charset=utf-8;"
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "contacts.csv";

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);

    } catch (error) {
        console.error(error);
        alert("Export failed!");
    }
});

// Initial Load
loadContacts();
