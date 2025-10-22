// Import exifr library from CDN for reading EXIF data
import exifr from "https://cdn.jsdelivr.net/npm/exifr@5/dist/lite.esm.js";

// DOM elements
const photoUpload = document.getElementById("photoUpload");
const contestDate = document.getElementById("contestDate");
const statusMessage = document.getElementById("statusMessage");
const submitButton = document.getElementById("submitButton");
const photoPreview = document.getElementById("photoPreview");

// Supported image MIME types
const SUPPORTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/tiff",
  "image/webp",
  "image/heic",
  "image/heif",
];

/**
 * Display a status message to the user
 * @param {string} message - The message to display
 * @param {string} type - Message type: 'success', 'error', or 'info'
 */
function showStatus(message, type = "info") {
  statusMessage.textContent = message;
  statusMessage.className = `status-message show ${type}`;

  // Auto-hide info messages after 5 seconds
  if (type === "info") {
    setTimeout(() => {
      statusMessage.classList.remove("show");
    }, 5000);
  }
}

/**
 * Format a date object to a readable string
 * @param {Date} date - The date to format
 * @returns {string} Formatted date string
 */
function formatDate(date) {
  const options = {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  };
  return date.toLocaleDateString("en-US", options);
}

/**
 * Format date for the input field (ISO format: YYYY-MM-DD)
 * @param {Date} date - The date to format
 * @returns {string} ISO formatted date string
 */
function formatDateForInput(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Validate that the file is an image
 * @param {File} file - The file to validate
 * @returns {boolean} True if file is a supported image type
 */
function isValidImageFile(file) {
  return SUPPORTED_IMAGE_TYPES.includes(file.type.toLowerCase());
}

/**
 * Extract date from EXIF data
 * @param {Object} exifData - EXIF data object from exifr
 * @returns {Date|null} Date object or null if no date found
 */
function extractDateFromExif(exifData) {
  // Try different EXIF date fields in order of preference
  const dateFields = [
    "DateTimeOriginal", // When the photo was taken
    "CreateDate", // Alternative date field
    "DateTime", // File modification date
    "DateTimeDigitized", // When the image was digitized
  ];

  for (const field of dateFields) {
    if (exifData[field]) {
      // exifr returns dates as Date objects or strings
      const dateValue = exifData[field];

      if (dateValue instanceof Date) {
        return dateValue;
      }

      // If it's a string, try to parse it
      if (typeof dateValue === "string") {
        const parsedDate = new Date(dateValue);
        if (!isNaN(parsedDate.getTime())) {
          return parsedDate;
        }
      }
    }
  }

  return null;
}

/**
 * Process the uploaded photo and extract date from EXIF
 * @param {File} file - The uploaded file
 */
async function processPhoto(file) {
  try {
    // Validate file type
    if (!isValidImageFile(file)) {
      showStatus(
        `❌ Invalid file type. Please upload a valid image file (JPEG, PNG, TIFF, WebP, or HEIC).`,
        "error"
      );
      return;
    }

    // Read EXIF data from the image
    let exifData;
    try {
      exifData = await exifr.parse(file, {
        tiff: true,
        xmp: true,
        icc: false,
        iptc: false,
        jfif: false,
        ihdr: false,
      });
    } catch (exifError) {
      console.error("EXIF parsing error:", exifError);
      showStatus(
        `❌ Could not read photo metadata. The image may be corrupted or doesn't contain EXIF data.`,
        "error"
      );
      return;
    }

    // Check if EXIF data exists
    if (!exifData || Object.keys(exifData).length === 0) {
      showStatus(
        `⚠️ No metadata found in this photo. Please upload a photo that contains date information (most photos from cameras and smartphones do).`,
        "error"
      );
      return;
    }

    // Extract date from EXIF data
    const photoDate = extractDateFromExif(exifData);

    if (!photoDate) {
      showStatus(
        `⚠️ No date information found in photo metadata. Please try a different photo.`,
        "error"
      );
      return;
    }

    // Check if date is valid
    if (isNaN(photoDate.getTime())) {
      showStatus(
        `⚠️ Invalid date found in photo metadata. Please try a different photo.`,
        "error"
      );
      return;
    }

    // Update the date input
    contestDate.value = formatDateForInput(photoDate);

    photoPreview.classList.add("show");

    // Show the formatted date in the display section
    submitButton.disabled = false;
  } catch (error) {
    console.error("Error processing photo:", error);
    showStatus(
      `❌ An unexpected error occurred while processing the photo. Please try again.`,
      "error"
    );
  }
}

/**
 * Handle file input change event
 */
photoUpload.addEventListener("change", (event) => {
  const file = event.target.files[0];

  if (!file) {
    return;
  }
  photoPreview.classList.remove("show");

  // Display the photo preview
  const reader = new FileReader();
  reader.onload = (e) => {
    photoPreview.src = e.target.result;
  };
  reader.readAsDataURL(file);

  // Reset previous status
  statusMessage.classList.remove("show");

  // Process the photo
  processPhoto(file);
});

// Prevent form submission (since this is just a demo)
document.getElementById("dateForm").addEventListener("submit", (event) => {
  event.preventDefault();
  alert("Date submitted: " + contestDate.value);
});

// Add drag and drop functionality
const container = document.querySelector(".container");
let dragCounter = 0;

["dragenter", "dragover", "dragleave", "drop"].forEach((eventName) => {
  container.addEventListener(eventName, preventDefaults, false);
});

function preventDefaults(e) {
  e.preventDefault();
  e.stopPropagation();
}

["dragenter", "dragover"].forEach((eventName) => {
  container.addEventListener(eventName, highlight, false);
});

["dragleave", "drop"].forEach((eventName) => {
  container.addEventListener(eventName, unhighlight, false);
});

function highlight(e) {
  dragCounter++;
  if (dragCounter === 1) {
    container.style.transform = "scale(1.02)";
    container.style.boxShadow = "0 25px 70px rgba(102, 126, 234, 0.4)";
  }
}

function unhighlight(e) {
  dragCounter--;
  if (dragCounter === 0) {
    container.style.transform = "scale(1)";
    container.style.boxShadow = "0 20px 60px rgba(0, 0, 0, 0.3)";
  }
}

container.addEventListener("drop", handleDrop, false);

function handleDrop(e) {
  dragCounter = 0;
  const dt = e.dataTransfer;
  const files = dt.files;

  if (files.length > 0) {
    photoUpload.files = files;
    // Trigger change event
    const event = new Event("change", { bubbles: true });
    photoUpload.dispatchEvent(event);
  }
}
