// Districts for the scratch card claim form. Values are the English names saved
// on the claim; the backend checks them against the same list (scratchCard.delivery.js).
export const DISTRICTS: readonly string[] = [
  "Bagerhat", "Bandarban", "Barguna", "Barishal", "Bhola", "Bogura", "Brahmanbaria", "Chandpur",
  "Chapai Nawabganj", "Chattogram", "Chuadanga", "Cox's Bazar", "Cumilla", "Dhaka", "Dinajpur",
  "Faridpur", "Feni", "Gaibandha", "Gazipur", "Gopalganj", "Habiganj", "Jamalpur", "Jashore",
  "Jhalokati", "Jhenaidah", "Joypurhat", "Khagrachhari", "Khulna", "Kishoreganj", "Kurigram",
  "Kushtia", "Lakshmipur", "Lalmonirhat", "Madaripur", "Magura", "Manikganj", "Meherpur",
  "Moulvibazar", "Munshiganj", "Mymensingh", "Naogaon", "Narail", "Narayanganj", "Narsingdi",
  "Natore", "Netrokona", "Nilphamari", "Noakhali", "Pabna", "Panchagarh", "Patuakhali", "Pirojpur",
  "Rajbari", "Rajshahi", "Rangamati", "Rangpur", "Satkhira", "Shariatpur", "Sherpur", "Sirajganj",
  "Sunamganj", "Sylhet", "Tangail", "Thakurgaon",
];

export const DHAKA_DISTRICT = "Dhaka";

// Delivery charge for the prize, paid online at the form.
// Dhaka district: 100, every other district: 150. Must match scratchCard.delivery.js.
export const SCRATCH_DELIVERY_CHARGE = { inside: 100, outside: 150 } as const;

export function scratchDeliveryCharge(district: string): number {
  return district === DHAKA_DISTRICT
    ? SCRATCH_DELIVERY_CHARGE.inside
    : SCRATCH_DELIVERY_CHARGE.outside;
}
