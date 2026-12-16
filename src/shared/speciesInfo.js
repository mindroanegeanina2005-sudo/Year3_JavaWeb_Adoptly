// src/shared/speciesInfo.js
// Single source of truth for pet species options & educational info (shared by Catalog & Admin).

export const SPECIES = [
  {
    value: 'dog',
    label: 'Dog',
    scientificName: 'Canis lupus familiaris',
    summary: 'Loyal, social companions that thrive on routine, exercise, and human interaction.',
    idealFor: 'Active individuals, families, and adopters with daily time for walks and training.',
    careNeeds: 'Daily walks and play, consistent positive training, grooming, and annual vet visits.',
  },
  {
    value: 'cat',
    label: 'Cat',
    scientificName: 'Felis catus',
    summary: 'Adaptable indoor companions that balance independent downtime with affectionate bonding.',
    idealFor: 'Apartment dwellers, quieter households, or adopters with busy daytime schedules.',
    careNeeds: 'Clean litter box, scratching posts, vertical climbing space, play sessions, and routine checkups.',
  },
  {
    value: 'rabbit',
    label: 'Rabbit',
    scientificName: 'Oryctolagus cuniculus',
    summary: 'Gentle, sensitive herbivores that can be litter-trained and enjoy calm, predictable homes.',
    idealFor: 'Patient adopters looking for a quiet, low-noise companion with safe indoor floor space.',
    careNeeds: 'Unlimited timothy hay, fresh leafy greens, daily exercise outside the enclosure, and gentle handling.',
  },
  {
    value: 'bird',
    label: 'Bird',
    scientificName: 'Aves',
    summary: 'Curious, vocal, and intelligent animals that form strong bonds with attentive caregivers.',
    idealFor: 'Adopters who enjoy interactive companionship and can offer supervised out-of-cage time.',
    careNeeds: 'Spacious cage, foraging toys, species-specific diet, and a safe, draft-free living area.',
  },
  {
    value: 'hamster',
    label: 'Hamster',
    scientificName: 'Cricetinae',
    summary: 'Small, mostly nocturnal pets that are active in the evening and fun to observe.',
    idealFor: 'Adopters seeking a compact pet suited to quiet evening routines.',
    careNeeds: 'Deep-bedding enclosure, solid-surface running wheel, hideouts, and gentle evening interaction.',
  },
  {
    value: 'horse',
    label: 'Horse',
    scientificName: 'Equus caballus',
    summary: 'Large, social herd animals requiring substantial land, shelter, and long-term commitment.',
    idealFor: 'Experienced owners or facilities with pasture, stabling, and dedicated care resources.',
    careNeeds: 'Adequate pasture/shelter, forage and feed, regular farrier hoof care, and equine vet care.',
  },
  {
    value: 'other',
    label: 'Other',
    scientificName: 'Various species',
    summary: 'Less common companion animals (such as reptiles or small mammals) with specialized habitats.',
    idealFor: 'Adopters prepared to research and maintain species-specific environmental needs.',
    careNeeds: 'Tailored enclosure temperature/humidity, specialized nutrition, and shelter care guidance.',
  },
]