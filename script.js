
// =====================================
// SGC MANAGEMENT SYSTEM
// =====================================

// LOAD SAVED DATA

let deliveries = JSON.parse(
    localStorage.getItem("sgc_deliveries")
) || [];

let orders = JSON.parse(
    localStorage.getItem("sgc_orders")
) || [];


// SAVE DATA

function saveData() {
    localStorage.setItem(
        "sgc_deliveries",
        JSON.stringify(deliveries)
    );

    localStorage.setItem(
        "sgc_orders",
        JSON.stringify(orders)
    );
}


// NAVIGATION

function showPage(pageId) {

    document.querySelectorAll(".page").forEach(page => {
        page.classList.add("hidden");
    });

    document.getElementById(pageId)
        .classList.remove("hidden");

    updateDashboard();
    displayDeliveries();
    displayInventory();
    displayOrders();
    updateFarmerList();
}


// GET CURRENT INVENTORY

function getInventory() {

    const inventory = {
        Rice: 0,
        Corn: 0,
        Wheat: 0
    };

    deliveries.forEach(delivery => {
        inventory[delivery.grain] +=
            Number(delivery.quantity);
    });

    orders.forEach(order => {
        if (order.status === "Confirmed") {
            inventory[order.grain] -=
                Number(order.quantity);
        }
    });

    return inventory;
}


// RECORD DELIVERY

document.getElementById("deliveryForm")
.addEventListener("submit", function(event) {

    event.preventDefault();

    const farmerId =
        document.getElementById("farmerId").value.trim();

    const farmerName =
        document.getElementById("farmerName").value.trim();

    const grain =
        document.getElementById("grainType").value;

    const quantity =
        Number(document.getElementById("quantity").value);

    if (!farmerId || !farmerName || !grain ||
        !Number.isFinite(quantity) || quantity <= 0) {

        alert("Please enter valid delivery information.");
        return;
    }

    const delivery = {
        id: Date.now(),
        farmerId: farmerId,
        farmerName: farmerName,
        grain: grain,
        quantity: quantity,
        date: new Date().toISOString()
    };

    deliveries.push(delivery);

    saveData();

    alert("Delivery successfully recorded!");

    this.reset();

    updateDashboard();
    displayDeliveries();
    displayInventory();
    updateFarmerList();
});


// FARMER QUICK LOOKUP

function updateFarmerList() {

    const farmers = {};

    deliveries.forEach(delivery => {
        farmers[delivery.farmerId] = delivery.farmerName;
    });

    const list = document.getElementById("farmerList");

    list.innerHTML = "";

    Object.entries(farmers).forEach(([id, name]) => {

        const option = document.createElement("option");

        option.value = id;
        option.label = name;

        list.appendChild(option);
    });
}

document.getElementById("farmerId")
.addEventListener("change", function() {

    const farmer = deliveries.find(
        d => d.farmerId === this.value.trim()
    );

    if (farmer) {
        document.getElementById("farmerName").value =
            farmer.farmerName;
    }
});


// UPDATE DASHBOARD

function updateDashboard() {

    const inventory = getInventory();

    const totalStock = Object.values(inventory)
        .reduce((sum, value) => sum + value, 0);

    document.getElementById("totalStock").textContent =
        totalStock.toFixed(2) + " kg";

    document.getElementById("totalDeliveries").textContent =
        deliveries.length;

    document.getElementById("totalOrders").textContent =
        orders.filter(o => o.status === "Confirmed").length;

    document.getElementById("dashboardInventory").innerHTML =
        Object.entries(inventory).map(([grain, stock]) => `
            <p><strong>${grain}:</strong>
            ${stock.toFixed(2)} kg</p>
        `).join("");

    // MONTHLY DELIVERY SUMMARY

    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    const monthlyTotal = deliveries
        .filter(d => {
            const date = new Date(d.date);

            return date.getMonth() === currentMonth &&
                   date.getFullYear() === currentYear;
        })
        .reduce((sum, d) => sum + Number(d.quantity), 0);

    document.getElementById("monthlySummary").textContent =
        monthlyTotal.toFixed(2) + " kg delivered this month";
}


// DISPLAY DELIVERY RECORDS

function displayDeliveries() {

    const container =
        document.getElementById("deliveryRecords");

    if (deliveries.length === 0) {
        container.innerHTML =
            '<p class="empty">No delivery records yet.</p>';
        return;
    }

    container.innerHTML = `
        <table>
            <tr>
                <th>Farmer ID</th>
                <th>Farmer Name</th>
                <th>Grain</th>
                <th>Quantity</th>
                <th>Date</th>
            </tr>

            ${deliveries.map(d => `
                <tr>
                    <td>${escapeHTML(d.farmerId)}</td>
                    <td>${escapeHTML(d.farmerName)}</td>
                    <td>${escapeHTML(d.grain)}</td>
                    <td>${Number(d.quantity).toFixed(2)} kg</td>
                    <td>${new Date(d.date).toLocaleDateString()}</td>
                </tr>
            `).join("")}
        </table>
    `;
}


// DISPLAY INVENTORY

function displayInventory() {

    const inventory = getInventory();

    document.getElementById("inventoryRecords").innerHTML = `
        <table>
            <tr>
                <th>Grain Type</th>
                <th>Available Stock</th>
            </tr>

            ${Object.entries(inventory).map(([grain, stock]) => `
                <tr>
                    <td>${grain}</td>
                    <td>${stock.toFixed(2)} kg</td>
                </tr>
            `).join("")}
        </table>
    `;
}


// BUYER ORDER

document.getElementById("orderForm")
.addEventListener("submit", function(event) {

    event.preventDefault();

    const buyer =
        document.getElementById("buyerName").value.trim();

    const grain =
        document.getElementById("orderGrain").value;

    const quantity =
        Number(document.getElementById("orderQuantity").value);

    if (!buyer || !grain ||
        !Number.isFinite(quantity) || quantity <= 0) {

        alert("Please enter valid order information.");
        return;
    }

    const inventory = getInventory();

    const availableStock = inventory[grain];

    if (quantity > availableStock) {

        alert(
            "Insufficient stock!\nAvailable: " +
            availableStock.toFixed(2) + " kg"
        );

        return;
    }

    const order = {
        id: Date.now(),
        buyer: buyer,
        grain: grain,
        quantity: quantity,
        date: new Date().toISOString(),
        status: "Confirmed"
    };

    orders.push(order);

    saveData();

    alert("Order successfully confirmed!");

    this.reset();

    updateDashboard();
    displayOrders();
    displayInventory();

    printReceipt(order);
});


// DISPLAY BUYER ORDERS

function displayOrders() {

    const container =
        document.getElementById("orderRecords");

    if (orders.length === 0) {
        container.innerHTML =
            '<p class="empty">No buyer orders yet.</p>';
        return;
    }

    container.innerHTML = `
        <table>
            <tr>
                <th>Buyer</th>
                <th>Grain</th>
                <th>Quantity</th>
                <th>Date</th>
                <th>Status</th>
            </tr>

            ${orders.map(o => `
                <tr>
                    <td>${escapeHTML(o.buyer)}</td>
                    <td>${escapeHTML(o.grain)}</td>
                    <td>${Number(o.quantity).toFixed(2)} kg</td>
                    <td>${new Date(o.date).toLocaleDateString()}</td>
                    <td>${escapeHTML(o.status)}</td>
                </tr>
            `).join("")}
        </table>
    `;
}


// PRINTABLE RECEIPT

function printReceipt(order) {

    const receipt = window.open("", "_blank");

    if (!receipt) {
        alert("Please allow pop-ups to print the receipt.");
        return;
    }

    receipt.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>SGC Order Receipt</title>
            <style>
                body {
                    font-family: Arial;
                    padding: 30px;
                }

                h2, h3 {
                    text-align: center;
                }

                hr {
                    margin: 20px 0;
                }

                p {
                    margin: 12px 0;
                }
            </style>
        </head>

        <body>
            <h2>Sintang Grains Cooperative</h2>
            <h3>Buyer Order Confirmation</h3>

            <hr>

            <p><strong>Receipt No:</strong> ${order.id}</p>
            <p><strong>Date:</strong>
                ${new Date(order.date).toLocaleString()}</p>
            <p><strong>Buyer:</strong> ${escapeHTML(order.buyer)}</p>
            <p><strong>Grain:</strong> ${escapeHTML(order.grain)}</p>
            <p><strong>Quantity:</strong> ${Number(order.quantity).toFixed(2)} kg</p>
            <p><strong>Status:</strong> ${escapeHTML(order.status)}</p>

            <hr>

            <h3>Thank you for your order!</h3>

            <script>
                window.onload = function() {
                    window.print();
                };
            <\/script>
        </body>
        </html>
    `);

    receipt.document.close();
}


// BASIC HTML ESCAPING

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}


// INITIALIZE SYSTEM

updateDashboard();
displayDeliveries();
displayInventory();
displayOrders();
updateFarmerList();
