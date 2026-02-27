const { ipcRenderer } = require('electron');

const cartList = document.getElementById('cartList');
const totalItemsEl = document.getElementById('totalItems');
const totalPriceEl = document.getElementById('totalPrice');

// --- Load cart and render ---
async function loadCart() {
  const products = await ipcRenderer.invoke('load-recommendations');

  cartList.innerHTML = "";

  if (!products || products.length === 0) {
    cartList.innerHTML = "<p>Your cart is empty.</p>";
    totalItemsEl.textContent = 0;
    totalPriceEl.textContent = "0.00";
    return;
  }

  let totalItems = 0;
  let totalPrice = 0;

  products.forEach(product => {

    totalItems += product.quantity;
    totalPrice += product.price * product.quantity;

    const div = document.createElement('div');
    div.classList.add('product-card');

    // Use placeholder if image_link missing
    const imageSrc = product.image_link || 'https://via.placeholder.com/100';

    div.innerHTML = `
      <div class="cart-item">
        <img src="${imageSrc}" 
            alt="${product.name}" 
            class="cart-image"
            onerror="this.src='https://via.placeholder.com/100';" />

        <div class="cart-details">
          <h3>${product.name}</h3>
          <p><strong>Brand:</strong> ${product.brand}</p>
          <p><strong>Type:</strong> ${product.product_type}</p>
          <p><strong>Price:</strong> USD ${product.price.toFixed(2)}</p>
          <p><strong>Rating:</strong> ${getStarRating(product.rating)}</p>
          <a href="${product.link}" target="_blank">View Product</a><br>
          <label>Quantity:</label>
          <input type="number" min="1" value="${product.quantity}" class="quantityInput" />
          <button class="updateBtn">Update</button>
          <button class="deleteBtn">Delete</button>
        </div>
      </div>
    `;

    // --- Update Quantity ---
    const updateBtn = div.querySelector('.updateBtn');
    const quantityInput = div.querySelector('.quantityInput');

    updateBtn.addEventListener('click', async () => {
      const newQty = parseInt(quantityInput.value) || 1;

      const confirmUpdate = confirm(
        `Are you sure you want to update the quantity to ${newQty}?`
      );

      if (!confirmUpdate) return;

      await ipcRenderer.invoke('update-recommendation', {
        id: product.id,
        quantity: newQty
      });

      loadCart();
    });

    // --- Delete Product ---
    const deleteBtn = div.querySelector('.deleteBtn');

    deleteBtn.addEventListener('click', async () => {
      const confirmDelete = confirm(
        `Are you sure you want to remove "${product.name}" from the cart?`
      );

      if (!confirmDelete) return;

      await ipcRenderer.invoke('delete-recommendation', product.id);

      loadCart();
    });

    cartList.appendChild(div);

  }); // forEach

  // --- Update summary ---
  totalItemsEl.textContent = totalItems;
  totalPriceEl.textContent = totalPrice.toFixed(2);
}

// --- Get Star Rating ---
function getStarRating(rating) {
  if (!rating) return "N/A";
  const rounded = Math.round(rating);
  let stars = "";
  for (let i = 0; i < rounded; i++) stars += "⭐";
  for (let i = rounded; i < 5; i++) stars += "☆";
  return stars;
}

// --- Initial load ---
loadCart();