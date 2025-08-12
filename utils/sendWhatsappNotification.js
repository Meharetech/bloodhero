const axios = require("axios");

const sendBloodRequestNotification = async ({
  mobile,
  name,
  bloodType,
  units,
  location,
  hospital,
  urgency,
  requiredBy
}) => {
  try {
    const apiKey = process.env.AISENSY_API_KEY;

    // Convert all parameters to strings to avoid "Template param must be string" error
    const templateParams = [
      String(name || "User"),         // $Name
      String(bloodType || "-"),       // $BloodType
      String(units || "1"),           // $Units
      String(location || "-"),        // $Location
      String(hospital || "-"),        // $Hospital
      String(urgency || "normal"),    // $Urgency
      String(requiredBy || "-")       // $RequiredBy
    ];

    const response = await axios.post("https://backend.aisensy.com/campaign/t1/api/v2", {
      apiKey,
      campaignName: "rahul", // replace with your real template campaign name
      destination: `91${mobile}`,
      userName: String(name || "User"),
      templateParams,
      source: "new-landing-page form",
      media: {},
      buttons: [],
      carouselCards: [],
      location: {},
      attributes: {},
      paramsFallbackValue: {
        Name: "User",
        BloodType: "-",
        Units: "1",
        Location: "-",
        Hospital: "-",
        Urgency: "-",
        RequiredBy: "-"
      }
    });

    return response.data;
  } catch (error) {
    console.error("Error sending WhatsApp blood request:", error?.response?.data || error.message);
    throw new Error("Failed to send WhatsApp blood request");
  }
};



const sendDonorAcceptanceConfirmation = async ({
  mobile,
  donorName,
  patientName,
  bloodType,
  hospitalName,
  location,
  requiredBy
}) => {
  try {
    const apiKey = process.env.AISENSY_API_KEY;

    // Convert all parameters to strings to avoid "Template param must be string" error
    const templateParams = [
      String(donorName || "Donor"),        // {{1}} - Donor Name
      String(patientName || "Patient"),    // {{2}} - Patient Name
      String(bloodType || "-"),            // {{3}} - Blood Type
      String(hospitalName || "-"),         // {{4}} - Hospital Name
      String(location || "-"),             // {{5}} - Location
      String(requiredBy || "-")            // {{6}} - Required By Date
    ];

    const response = await axios.post("https://backend.aisensy.com/campaign/t1/api/v2", {
      apiKey,
      campaignName: "blood_request_acceptance",
      destination: `91${mobile}`,
      userName: String(donorName || "Donor"),
      templateParams,
      source: "new-landing-page form",
      media: {
        url: "https://whatsapp-media-library.s3.ap-south-1.amazonaws.com/IMAGE/6353da2e153a147b991dd812/4958901_highanglekidcheatingschooltestmin.jpg",
        filename: "sample_media"
      },
      buttons: [],
      carouselCards: [],
      location: {},
      attributes: {},
      paramsFallbackValue: {
        "1": "Donor",
        "2": "Patient",
        "3": "Blood Type",
        "4": "Hospital",
        "5": "Location",
        "6": "Date"
      }
    });

    return response.data;
  } catch (error) {
    console.error("Error sending WhatsApp donor acceptance confirmation:", error?.response?.data || error.message);
    throw new Error("Failed to send WhatsApp donor acceptance confirmation");
  }
};

module.exports = {
  sendBloodRequestNotification,
  sendDonorAcceptanceConfirmation
};
