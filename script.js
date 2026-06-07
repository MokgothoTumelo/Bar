// DOM Elements
const dateInput = document.getElementById("date");
const nameInput = document.getElementById("clientName");
const phoneInput = document.getElementById("clientPhone");
const form = document.getElementById("bookingForm");
const errorEl = document.getElementById("error");
const messageEl = document.getElementById("message");
const addressSection = document.getElementById("addressSection");
const streetAddressInput = document.getElementById("streetAddress");
const citySuburbInput = document.getElementById("citySuburb");
const postalCodeInput = document.getElementById("postalCode");

const WHATSAPP_NUMBER = "27673666047";

// State
let selectedCut = "";
let selectedType = "";
let selectedSlot = null;

// Storage functions
function getBookings() {
  try {
    return JSON.parse(localStorage.getItem("barberBookings") || "{}");
  } catch {
    return {};
  }
}

function saveBookings(data) {
  localStorage.setItem("barberBookings", JSON.stringify(data));
}

// Helper: full address
function getFullAddress() {
  const street = streetAddressInput?.value.trim() || "";
  const city = citySuburbInput?.value.trim() || "";
  const postal = postalCodeInput?.value.trim() || "";
  return [street, city, postal].filter(p => p !== "").join(", ") || "Not provided";
}

// Send WhatsApp message
function sendWhatsAppMessage(bookingDetails) {
  let addressLine = "";
  if (bookingDetails.type === "House Call" && bookingDetails.address && bookingDetails.address !== "Not provided") {
    addressLine = `%0A📍 *Address:* ${encodeURIComponent(bookingDetails.address)}`;
  }
  const message = `*NEW BARBER BOOKING* %0A%0A *Client:* ${encodeURIComponent(bookingDetails.name)}%0A *Date:* ${bookingDetails.date}%0A *Time:* ${bookingDetails.time}%0A *Cut:* ${bookingDetails.cut}%0A *Type:* ${bookingDetails.type}${addressLine}%0A *Contact:* ${bookingDetails.phone || "Not provided"}%0A%0A *Walk in a king, walk out sharper!* `;
  const barberWhatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${message}`;
  window.open(barberWhatsappUrl, "_blank");
}

// Update available slots based on selected date
function updateAvailableSlots() {
  const date = dateInput.value;
  const allSlots = document.querySelectorAll("#slots .slot");
  
  if (!date) {
    allSlots.forEach(slot => {
      slot.style.display = "";
      slot.classList.remove("selected");
    });
    selectedSlot = null;
    return;
  }
  
  const bookings = getBookings();
  const takenSlots = (bookings[date] || []).map(b => b.time);
  
  allSlots.forEach(slot => {
    const time = slot.getAttribute("data-time");
    if (takenSlots.includes(time)) {
      slot.style.display = "none";
      if (selectedSlot === time) {
        selectedSlot = null;
        slot.classList.remove("selected");
      }
    } else {
      slot.style.display = "";
    }
  });
  
  renderSlotSelection();
}

function renderSlotSelection() {
  const allSlots = document.querySelectorAll("#slots .slot");
  allSlots.forEach(slot => {
    const time = slot.getAttribute("data-time");
    if (selectedSlot === time) {
      slot.classList.add("selected");
    } else {
      slot.classList.remove("selected");
    }
  });
}

// Handle cut selection
function initCutSelection() {
  const cutOptions = document.querySelectorAll("#cuts .option");
  cutOptions.forEach(option => {
    option.addEventListener("click", () => {
      cutOptions.forEach(opt => opt.classList.remove("active"));
      option.classList.add("active");
      selectedCut = option.getAttribute("data-cut");
      errorEl.textContent = "";
    });
  });
}

// Handle type selection with address toggle
function initTypeSelection() {
  const typeOptions = document.querySelectorAll("#types .option");
  typeOptions.forEach(option => {
    option.addEventListener("click", () => {
      typeOptions.forEach(opt => opt.classList.remove("active"));
      option.classList.add("active");
      selectedType = option.getAttribute("data-type");
      errorEl.textContent = "";
      
      if (selectedType === "House Call") {
        addressSection.style.display = "block";
      } else {
        addressSection.style.display = "none";
        if (streetAddressInput) streetAddressInput.value = "";
        if (citySuburbInput) citySuburbInput.value = "";
        if (postalCodeInput) postalCodeInput.value = "";
      }
    });
  });
}

// Handle slot selection with event delegation
function attachSlotEvents() {
  const slots = document.querySelectorAll("#slots .slot");
  slots.forEach(slot => {
    slot.removeEventListener("click", slot._listener);
    const handler = () => {
      const date = dateInput.value;
      if (!date) {
        errorEl.textContent = "Please pick a date first.";
        return;
      }
      
      const time = slot.getAttribute("data-time");
      const bookings = getBookings();
      const takenSlots = (bookings[date] || []).map(b => b.time);
      
      if (takenSlots.includes(time)) {
        errorEl.textContent = "This time slot is already booked.";
        return;
      }
      
      if (selectedSlot === time) {
        selectedSlot = null;
        slot.classList.remove("selected");
      } else {
        selectedSlot = time;
        document.querySelectorAll("#slots .slot").forEach(s => s.classList.remove("selected"));
        slot.classList.add("selected");
      }
      errorEl.textContent = "";
    };
    slot.addEventListener("click", handler);
    slot._listener = handler;
  });
}

// Validate address for house call
function validateHouseCallAddress() {
  if (selectedType !== "House Call") return true;
  
  const street = streetAddressInput?.value.trim();
  const city = citySuburbInput?.value.trim();
  
  if (!street) {
    errorEl.textContent = "Please provide your street address for the house call.";
    return false;
  }
  if (!city) {
    errorEl.textContent = "Please provide your city or suburb for the house call.";
    return false;
  }
  return true;
}

// Form submission
form.addEventListener("submit", (e) => {
  e.preventDefault();
  errorEl.textContent = "";
  messageEl.innerHTML = "";

  const date = dateInput.value;
  const name = nameInput.value.trim();
  const phoneRaw = phoneInput.value.trim();

  if (!date) {
    errorEl.textContent = "Please pick a date.";
    return;
  }
  if (!selectedCut) {
    errorEl.textContent = "Please choose a haircut.";
    return;
  }
  if (!selectedSlot) {
    errorEl.textContent = "Please select a time slot.";
    return;
  }
  if (!selectedType) {
    errorEl.textContent = "Please choose an appointment type.";
    return;
  }
  if (!name) {
    errorEl.textContent = "Please enter your name.";
    return;
  }
  if (!validateHouseCallAddress()) {
    return;
  }

  // Double-check slot availability
  const bookings = getBookings();
  const takenSlots = (bookings[date] || []).map(b => b.time);
  if (takenSlots.includes(selectedSlot)) {
    errorEl.textContent = "Sorry, this time slot was just taken. Please pick another.";
    updateAvailableSlots();
    attachSlotEvents();
    return;
  }

  // Build address string if house call
  let addressString = "";
  if (selectedType === "House Call") {
    addressString = getFullAddress();
  }

  // Save to localStorage
  if (!bookings[date]) bookings[date] = [];
  bookings[date].push({
    name: name,
    time: selectedSlot,
    cut: selectedCut,
    type: selectedType,
    phone: phoneRaw || "Not provided",
    address: addressString || "Shop Visit - no address"
  });
  saveBookings(bookings);

  // Prepare booking details for WhatsApp
  const bookingDetails = {
    name: name,
    date: date,
    time: selectedSlot,
    cut: selectedCut,
    type: selectedType,
    phone: phoneRaw || "Not provided",
    address: addressString || "Shop Visit - no address"
  };

  // Send WhatsApp message
  sendWhatsAppMessage(bookingDetails);

  // Show success message
  let successMsg = `✓ Booked, ${name}! ${selectedCut} at ${selectedSlot} on ${date}.`;
  if (selectedType === "House Call" && addressString && addressString !== "Not provided") {
    successMsg += `<br>📍 House call address: ${addressString}`;
  }
  successMsg += `<br>📱 WhatsApp notification sent to barber. We'll confirm shortly.<br><br><a href="index.html" style="color: var(--gold);">← Return to Home</a>`;
  messageEl.innerHTML = successMsg;

  // Reset form UI
  selectedCut = "";
  selectedType = "";
  selectedSlot = null;
  
  document.querySelectorAll("#cuts .option").forEach(opt => opt.classList.remove("active"));
  document.querySelectorAll("#types .option").forEach(opt => opt.classList.remove("active"));
  document.querySelectorAll("#slots .slot").forEach(slot => slot.classList.remove("selected"));
  
  addressSection.style.display = "none";
  if (streetAddressInput) streetAddressInput.value = "";
  if (citySuburbInput) citySuburbInput.value = "";
  if (postalCodeInput) postalCodeInput.value = "";
  
  dateInput.value = "";
  nameInput.value = "";
  phoneInput.value = "";
  
  updateAvailableSlots();
  attachSlotEvents();
});

// Date change handler
dateInput.addEventListener("change", () => {
  selectedSlot = null;
  updateAvailableSlots();
  attachSlotEvents();
  errorEl.textContent = "";
});

// Set min date to today
const today = new Date().toISOString().split("T")[0];
dateInput.min = today;

// Initialize all
function init() {
  initCutSelection();
  initTypeSelection();
  updateAvailableSlots();
  attachSlotEvents();
}

init();