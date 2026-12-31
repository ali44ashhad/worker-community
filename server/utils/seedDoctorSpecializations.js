import DoctorSpecialization from "../models/doctorSpecialization.model.js";

const DEFAULT_SPECIALIZATIONS = [
  "General Physician",
  "Dentist",
  "Cardiologist",
  "Dermatologist",
  "Gynecologist",
  "Pediatrician",
  "Orthopedic",
  "ENT Specialist",
  "Neurologist",
  "Physiotherapist",
];

export async function seedDoctorSpecializationsIfMissing() {
  for (let index = 0; index < DEFAULT_SPECIALIZATIONS.length; index += 1) {
    await DoctorSpecialization.updateOne(
      { name: DEFAULT_SPECIALIZATIONS[index] },
      {
        $setOnInsert: {
          name: DEFAULT_SPECIALIZATIONS[index],
          description: "",
          sortOrder: index,
          isActive: true,
        },
      },
      { upsert: true }
    );
  }
}
