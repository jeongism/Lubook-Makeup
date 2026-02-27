const { ipcRenderer } = require('electron');

const searchBtn = document.getElementById('searchBtn');
const resultDiv = document.getElementById('result');
const cartBtn = document.getElementById('cartBtn');

const brandSelect = document.getElementById('brandSelect');
const typeSelect = document.getElementById('typeSelect');
const budgetInput = document.getElementById('budgetInput');

const API_URL = 'http://makeup-api.herokuapp.com/api/v1/products.json';

// Pagination + Storage
let currentPage = 1;
const itemsPerPage = 15;
let filteredProducts = [];
let allProducts = [];

/* =========================
   Open Cart Window
========================= */
cartBtn.addEventListener('click', () => {
  ipcRenderer.send('open-cart-window');
});

/* =========================
   Randomize Array
========================= */
function shuffleArray(arr) {
  return [...arr].sort(() => Math.random() - 0.5);
}

/* =========================
   Get Star Rating
========================= */
function getStarRating(rating) {
  if (!rating) return "N/A";
  const rounded = Math.round(rating);
  let stars = "";
  for (let i = 0; i < rounded; i++) stars += "⭐";
  for (let i = rounded; i < 5; i++) stars += "☆";
  return stars;
}

/* =========================
   Initialize Products
========================= */
async function initializeProducts() {
  resultDiv.innerHTML = "<p>Loading products...</p>";

  try {
    const response = await fetch(API_URL);
    const data = await response.json();

    // Filter valid prices
    allProducts = data.filter(item => {
      const price = parseFloat(item.price);
      return item.price !== null && !isNaN(price) && price > 0;
    });

    // Shuffle products for first load
    filteredProducts = shuffleArray(allProducts);

    displayProducts(filteredProducts);

  } catch (error) {
    console.error("API Error:", error);
    resultDiv.innerHTML = "<p>Error fetching products.</p>";
  }
}

/* =========================
   Display Products
========================= */
function displayProducts(products) {
  const totalPages = Math.ceil(products.length / itemsPerPage);
  if (currentPage > totalPages) currentPage = totalPages || 1;

  const start = (currentPage - 1) * itemsPerPage;
  const end = start + itemsPerPage;
  const productsToShow = products.slice(start, end);

  resultDiv.innerHTML = "";

  if (productsToShow.length === 0) {
    resultDiv.innerHTML = "<p>No products found.</p>";
    return;
  }

  productsToShow.forEach(product => {
    const price = parseFloat(product.price);
    const rating = product.rating || "N/A";

    const div = document.createElement('div');
    div.classList.add('product-card');

    div.innerHTML = `
      <img src="${product.image_link}" 
          alt="${product.name}" 
          class="product-image"
          onerror="this.src='https://via.placeholder.com/150';" />

      <h3>${product.name}</h3>
      <p><strong>Brand:</strong> ${product.brand}</p>
      <p><strong>Type:</strong> ${product.product_type}</p>
      <p><strong>Price:</strong> USD ${price.toFixed(2)}</p>
      <p><strong>Rating:</strong> ${getStarRating(product.rating)}</p>

      <a href="${product.product_link}" target="_blank">View Product</a><br>
      <label>Quantity:</label>
      <input type="number" min="1" value="1" class="quantityInput" />
      <button class="addBtn">Add</button>
    `;

    // Image click popup
    const modal = document.getElementById('imageModal');
    const modalImg = document.getElementById('modalImg');
    const captionText = document.getElementById('caption');
    const spanClose = document.getElementsByClassName("close")[0];

    div.querySelector('.product-image').addEventListener('click', () => {
      modal.style.display = "block";
      modalImg.src = product.image_link;
      captionText.innerHTML = product.name;
    });

    spanClose.onclick = () => modal.style.display = "none";
    modal.onclick = (e) => { if (e.target === modal) modal.style.display = "none"; }

    // Add to Cart
    const addBtn = div.querySelector('.addBtn');
    const quantityInput = div.querySelector('.quantityInput');

    addBtn.addEventListener('click', () => {
      const quantity = parseInt(quantityInput.value) || 1;
      const productData = {
        id: product.id,
        name: product.name,
        brand: product.brand,
        product_type: product.product_type,
        price: price,
        rating: rating,
        link: product.product_link,
        quantity: quantity,
        image_link: product.image_link
      };
      ipcRenderer.send('save-recommendation', productData);
      alert(`${product.name} added to cart!`);
    });

    resultDiv.appendChild(div);
  });

  updatePaginationControls(products.length);
}

/* =========================
   Pagination Controls
========================= */
function updatePaginationControls(totalItems) {
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const pageInfo = document.getElementById('pageInfo');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');

  pageInfo.textContent = `Page ${currentPage} of ${totalPages || 1}`;
  prevBtn.disabled = currentPage === 1;
  nextBtn.disabled = currentPage === totalPages || totalPages === 0;

  prevBtn.onclick = () => { if (currentPage > 1) { currentPage--; displayProducts(filteredProducts); } };
  nextBtn.onclick = () => { if (currentPage < totalPages) { currentPage++; displayProducts(filteredProducts); } };
}

/* =========================
   Search / Filter Button
========================= */
searchBtn.addEventListener('click', () => {
  const brand = brandSelect.value;
  const type = typeSelect.value;
  const maxBudget = parseFloat(budgetInput.value) || Infinity;

  currentPage = 1;

  filteredProducts = allProducts.filter(item => {
    const price = parseFloat(item.price);
    return (
      (!brand || item.brand?.toLowerCase() === brand.toLowerCase()) &&
      (!type || item.product_type?.toLowerCase() === type.toLowerCase()) &&
      price <= maxBudget
    );
  });

  displayProducts(filteredProducts);
});

/* =========================
   Start App
========================= */
initializeProducts();