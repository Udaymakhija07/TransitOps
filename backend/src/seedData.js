const bcrypt = require('bcryptjs');

let seedPromise = null;

/**
 * Seeds users and realistic logistics operations data if the database is empty
 * or when forceClean is true (CLI seed).
 */
async function seedDatabase(prisma, { forceClean = false } = {}) {
  if (forceClean) {
    await prisma.expense.deleteMany();
    await prisma.fuelLog.deleteMany();
    await prisma.maintenance.deleteMany();
    await prisma.trip.deleteMany();
    await prisma.driver.deleteMany();
    await prisma.vehicle.deleteMany();
    await prisma.user.deleteMany();
  } else {
    const vehicleCount = await prisma.vehicle.count();
    if (vehicleCount > 0) {
      return { seeded: false };
    }
  }

  const passwordHash = await bcrypt.hash('password123', 10);

  const defaultUsers = [
    { email: 'manager@transitops.com', role: 'manager', name: 'Vikramaditya Joshi' },
    { email: 'dispatcher@transitops.com', role: 'dispatcher', name: 'Meera Krishnan' },
    { email: 'safety@transitops.com', role: 'safety', name: 'Arvind Menon' },
    { email: 'analyst@transitops.com', role: 'analyst', name: 'Siddharth Mehta' },
    { email: 'driver@transitops.com', role: 'driver', name: 'Amit Singh' }
  ];

  for (const u of defaultUsers) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role },
      create: {
        email: u.email,
        password: passwordHash,
        role: u.role,
        name: u.name
      }
    });
  }

  // Ensure there are no orphaned vehicles/drivers if partially seeded
  if (!forceClean) {
    await prisma.expense.deleteMany();
    await prisma.fuelLog.deleteMany();
    await prisma.maintenance.deleteMany();
    await prisma.trip.deleteMany();
    await prisma.driver.deleteMany();
    await prisma.vehicle.deleteMany();
  }

  const now = Date.now();
  const day = 1000 * 60 * 60 * 24;

  // 12 Realistic Fleet Vehicles
  const v1 = await prisma.vehicle.create({
    data: {
      name: 'Tata Prima 5530.S',
      registrationNumber: 'MH-46-BT-4821',
      vehicleType: 'truck',
      maxLoadCapacity: 28000,
      odometer: 84320.0,
      acquisitionCost: 112000.0,
      status: 'on_trip',
      region: 'West Corridor',
      revenue: 38400.0,
    }
  });

  const v2 = await prisma.vehicle.create({
    data: {
      name: 'Volvo FH16 Globetrotter',
      registrationNumber: 'MH-12-TR-9991',
      vehicleType: 'truck',
      maxLoadCapacity: 32000,
      odometer: 54180.0,
      acquisitionCost: 142000.0,
      status: 'available',
      region: 'West Corridor',
      revenue: 46200.0,
    }
  });

  const v3 = await prisma.vehicle.create({
    data: {
      name: 'Ashok Leyland 4220',
      registrationNumber: 'DL-01-GC-7742',
      vehicleType: 'truck',
      maxLoadCapacity: 24000,
      odometer: 118650.0,
      acquisitionCost: 95000.0,
      status: 'on_trip',
      region: 'North Corridor',
      revenue: 31900.0,
    }
  });

  const v4 = await prisma.vehicle.create({
    data: {
      name: 'BharatBenz 3528C',
      registrationNumber: 'TN-09-CR-3310',
      vehicleType: 'truck',
      maxLoadCapacity: 22000,
      odometer: 67400.0,
      acquisitionCost: 98500.0,
      status: 'in_shop',
      region: 'South Corridor',
      revenue: 24100.0,
    }
  });

  const v5 = await prisma.vehicle.create({
    data: {
      name: 'Eicher Pro 6048',
      registrationNumber: 'KA-03-FT-6198',
      vehicleType: 'truck',
      maxLoadCapacity: 26000,
      odometer: 41200.0,
      acquisitionCost: 88000.0,
      status: 'available',
      region: 'South Corridor',
      revenue: 29500.0,
    }
  });

  const v6 = await prisma.vehicle.create({
    data: {
      name: 'Mercedes Sprinter 417',
      registrationNumber: 'MH-04-VN-2104',
      vehicleType: 'van',
      maxLoadCapacity: 4200,
      odometer: 29840.0,
      acquisitionCost: 48000.0,
      status: 'on_trip',
      region: 'West Corridor',
      revenue: 18750.0,
    }
  });

  const v7 = await prisma.vehicle.create({
    data: {
      name: 'Ford Transit 350 HD',
      registrationNumber: 'DL-04-VN-8831',
      vehicleType: 'van',
      maxLoadCapacity: 3800,
      odometer: 19420.0,
      acquisitionCost: 41500.0,
      status: 'available',
      region: 'North Corridor',
      revenue: 14600.0,
    }
  });

  const v8 = await prisma.vehicle.create({
    data: {
      name: 'Force Traveller Cargo',
      registrationNumber: 'KA-01-VN-5502',
      vehicleType: 'van',
      maxLoadCapacity: 3200,
      odometer: 52300.0,
      acquisitionCost: 28000.0,
      status: 'on_trip',
      region: 'South Corridor',
      revenue: 11800.0,
    }
  });

  const v9 = await prisma.vehicle.create({
    data: {
      name: 'Tata Ace Gold Cx',
      registrationNumber: 'WB-02-LC-1190',
      vehicleType: 'van',
      maxLoadCapacity: 1500,
      odometer: 36900.0,
      acquisitionCost: 14500.0,
      status: 'available',
      region: 'East Corridor',
      revenue: 7900.0,
    }
  });

  const v10 = await prisma.vehicle.create({
    data: {
      name: 'Mahindra Bolero Pik-Up',
      registrationNumber: 'WB-06-LC-4429',
      vehicleType: 'van',
      maxLoadCapacity: 1700,
      odometer: 74100.0,
      acquisitionCost: 16200.0,
      status: 'in_shop',
      region: 'East Corridor',
      revenue: 8400.0,
    }
  });

  const v11 = await prisma.vehicle.create({
    data: {
      name: 'Piaggio Ape E-Xtra Cargo',
      registrationNumber: 'MH-02-EV-0912',
      vehicleType: 'bike',
      maxLoadCapacity: 450,
      odometer: 6420.0,
      acquisitionCost: 4800.0,
      status: 'available',
      region: 'Mumbai Metro',
      revenue: 2650.0,
    }
  });

  const v12 = await prisma.vehicle.create({
    data: {
      name: 'Suzuki Super Carry CNG',
      registrationNumber: 'MH-12-TR-9995',
      vehicleType: 'van',
      maxLoadCapacity: 1200,
      odometer: 142800.0,
      acquisitionCost: 13000.0,
      status: 'retired',
      region: 'West Corridor',
      revenue: 9100.0,
    }
  });

  // 10 Drivers
  const d1 = await prisma.driver.create({
    data: {
      name: 'Rajesh Kumar',
      licenseNumber: 'MH-1420190001',
      licenseCategory: 'Heavy Commercial (HCV)',
      licenseExpiryDate: new Date(now + day * 480),
      contactNumber: '+91 98204 51290',
      safetyScore: 96.2,
      status: 'available',
    }
  });

  const d2 = await prisma.driver.create({
    data: {
      name: 'Amit Singh',
      licenseNumber: 'DL-1420190002',
      licenseCategory: 'Heavy Commercial (HCV)',
      licenseExpiryDate: new Date(now + day * 310),
      contactNumber: '+91 98112 73841',
      safetyScore: 91.5,
      status: 'on_trip',
    }
  });

  const d3 = await prisma.driver.create({
    data: {
      name: 'Rohan Deshmukh',
      licenseNumber: 'MH-1420200118',
      licenseCategory: 'Heavy Commercial (HCV)',
      licenseExpiryDate: new Date(now + day * 9), // Expiring in 9 days
      contactNumber: '+91 97654 22109',
      safetyScore: 93.0,
      status: 'available',
    }
  });

  const d4 = await prisma.driver.create({
    data: {
      name: 'Vikramjit Gill',
      licenseNumber: 'PB-0820180442',
      licenseCategory: 'Heavy Transport (HTV)',
      licenseExpiryDate: new Date(now + day * 620),
      contactNumber: '+91 98720 88412',
      safetyScore: 97.8,
      status: 'on_trip',
    }
  });

  const d5 = await prisma.driver.create({
    data: {
      name: 'Karthik Subramanian',
      licenseNumber: 'TN-0920210773',
      licenseCategory: 'Light Commercial (LCV)',
      licenseExpiryDate: new Date(now + day * 12), // Expiring in 12 days
      contactNumber: '+91 98401 66320',
      safetyScore: 89.4,
      status: 'on_trip',
    }
  });

  const d6 = await prisma.driver.create({
    data: {
      name: 'Imran Sheikh',
      licenseNumber: 'MH-0420190551',
      licenseCategory: 'Light Commercial (LCV)',
      licenseExpiryDate: new Date(now + day * 275),
      contactNumber: '+91 99201 34892',
      safetyScore: 94.0,
      status: 'on_trip',
    }
  });

  const d7 = await prisma.driver.create({
    data: {
      name: 'Devendra Patil',
      licenseNumber: 'MH-1220170884',
      licenseCategory: 'Heavy Transport (HTV)',
      licenseExpiryDate: new Date(now + day * 410),
      contactNumber: '+91 98902 11904',
      safetyScore: 54.5,
      status: 'suspended',
    }
  });

  const d8 = await prisma.driver.create({
    data: {
      name: 'Suresh Kulkarni',
      licenseNumber: 'KA-0320200319',
      licenseCategory: 'Heavy Commercial (HCV)',
      licenseExpiryDate: new Date(now + day * 540),
      contactNumber: '+91 98450 77218',
      safetyScore: 98.1,
      status: 'available',
    }
  });

  const d9 = await prisma.driver.create({
    data: {
      name: 'Farhan Siddiqui',
      licenseNumber: 'WB-0220210615',
      licenseCategory: 'Light Motor Vehicle',
      licenseExpiryDate: new Date(now + day * 195),
      contactNumber: '+91 98301 55921',
      safetyScore: 86.5,
      status: 'available',
    }
  });

  const d10 = await prisma.driver.create({
    data: {
      name: 'Manpreet Brar',
      licenseNumber: 'DL-0120190927',
      licenseCategory: 'Light Commercial (LCV)',
      licenseExpiryDate: new Date(now + day * 340),
      contactNumber: '+91 98180 44219',
      safetyScore: 92.3,
      status: 'off_duty',
    }
  });

  // Historical Completed Trips (8)
  const t1 = await prisma.trip.create({
    data: {
      name: 'TRIP-00101',
      source: 'JNPT Port, Navi Mumbai',
      destination: 'Chakan Industrial Park, Pune',
      vehicleId: v2.id,
      driverId: d1.id,
      cargoWeight: 21400.0,
      plannedDistance: 148.0,
      actualDistance: 151.0,
      fuelConsumed: 39.2,
      state: 'completed',
      dispatchDate: new Date(now - day * 14),
      completionDate: new Date(now - day * 14 + 1000 * 60 * 60 * 4),
    }
  });

  const t2 = await prisma.trip.create({
    data: {
      name: 'TRIP-00102',
      source: 'Bhiwandi Logistics Hub',
      destination: 'Sanand GIDC, Ahmedabad',
      vehicleId: v1.id,
      driverId: d2.id,
      cargoWeight: 19800.0,
      plannedDistance: 524.0,
      actualDistance: 531.0,
      fuelConsumed: 132.5,
      state: 'completed',
      dispatchDate: new Date(now - day * 11),
      completionDate: new Date(now - day * 10),
    }
  });

  const t3 = await prisma.trip.create({
    data: {
      name: 'TRIP-00103',
      source: 'Tughlakabad ICD, Delhi',
      destination: 'Sitapura Industrial Area, Jaipur',
      vehicleId: v7.id,
      driverId: d10.id,
      cargoWeight: 2850.0,
      plannedDistance: 278.0,
      actualDistance: 282.0,
      fuelConsumed: 28.4,
      state: 'completed',
      dispatchDate: new Date(now - day * 9),
      completionDate: new Date(now - day * 9 + 1000 * 60 * 60 * 6),
    }
  });

  const t4 = await prisma.trip.create({
    data: {
      name: 'TRIP-00104',
      source: 'Chennai Ennore Port',
      destination: 'Hosur SIPCOT Phase II',
      vehicleId: v5.id,
      driverId: d8.id,
      cargoWeight: 18600.0,
      plannedDistance: 312.0,
      actualDistance: 318.0,
      fuelConsumed: 76.0,
      state: 'completed',
      dispatchDate: new Date(now - day * 7),
      completionDate: new Date(now - day * 6),
    }
  });

  const t5 = await prisma.trip.create({
    data: {
      name: 'TRIP-00105',
      source: 'Dankuni Freight Terminal',
      destination: 'Haldia Dock Complex',
      vehicleId: v9.id,
      driverId: d9.id,
      cargoWeight: 1180.0,
      plannedDistance: 126.0,
      actualDistance: 129.0,
      fuelConsumed: 10.6,
      state: 'completed',
      dispatchDate: new Date(now - day * 5),
      completionDate: new Date(now - day * 5 + 1000 * 60 * 60 * 3),
    }
  });

  const t6 = await prisma.trip.create({
    data: {
      name: 'TRIP-00106',
      source: 'Andheri East Fulfillment',
      destination: 'Thane Wagle Estate',
      vehicleId: v11.id,
      driverId: d6.id,
      cargoWeight: 320.0,
      plannedDistance: 28.0,
      actualDistance: 30.0,
      fuelConsumed: 2.1,
      state: 'completed',
      dispatchDate: new Date(now - day * 4),
      completionDate: new Date(now - day * 4 + 1000 * 60 * 90),
    }
  });

  const t7 = await prisma.trip.create({
    data: {
      name: 'TRIP-00107',
      source: 'Gurugram Manesar Depot',
      destination: 'Ludhiana Focal Point',
      vehicleId: v3.id,
      driverId: d4.id,
      cargoWeight: 20500.0,
      plannedDistance: 342.0,
      actualDistance: 349.0,
      fuelConsumed: 88.5,
      state: 'completed',
      dispatchDate: new Date(now - day * 3),
      completionDate: new Date(now - day * 2),
    }
  });

  const t8 = await prisma.trip.create({
    data: {
      name: 'TRIP-00108',
      source: 'Peenya Hub, Bengaluru',
      destination: 'Sriperumbudur Park',
      vehicleId: v8.id,
      driverId: d5.id,
      cargoWeight: 2640.0,
      plannedDistance: 308.0,
      actualDistance: 314.0,
      fuelConsumed: 33.8,
      state: 'completed',
      dispatchDate: new Date(now - day * 2),
      completionDate: new Date(now - day * 1),
    }
  });

  // Active Dispatched Trips (4 — matching v1, v3, v6, v8 and d2, d4, d5, d6)
  await prisma.trip.create({
    data: {
      name: 'TRIP-00109',
      source: 'Mumbai JNPT Terminal',
      destination: 'Nashik Ambad MIDC',
      vehicleId: v1.id,
      driverId: d2.id,
      cargoWeight: 23400.0,
      plannedDistance: 184.0,
      state: 'dispatched',
      dispatchDate: new Date(now - 1000 * 60 * 60 * 3),
    }
  });

  await prisma.trip.create({
    data: {
      name: 'TRIP-00110',
      source: 'Okhla Phase III, Delhi',
      destination: 'Kanpur Panki Depot',
      vehicleId: v3.id,
      driverId: d4.id,
      cargoWeight: 19200.0,
      plannedDistance: 468.0,
      state: 'dispatched',
      dispatchDate: new Date(now - 1000 * 60 * 60 * 5),
    }
  });

  await prisma.trip.create({
    data: {
      name: 'TRIP-00111',
      source: 'Taloja Cold Storage',
      destination: 'Vashi APMC Market',
      vehicleId: v6.id,
      driverId: d6.id,
      cargoWeight: 3450.0,
      plannedDistance: 42.0,
      state: 'dispatched',
      dispatchDate: new Date(now - 1000 * 60 * 60 * 1),
    }
  });

  await prisma.trip.create({
    data: {
      name: 'TRIP-00112',
      source: 'Whitefield Electronics Hub',
      destination: 'Mysuru Hebbal Depot',
      vehicleId: v8.id,
      driverId: d5.id,
      cargoWeight: 2150.0,
      plannedDistance: 158.0,
      state: 'dispatched',
      dispatchDate: new Date(now - 1000 * 60 * 60 * 2),
    }
  });

  // Planned Draft Trips (3 — ready to dispatch)
  await prisma.trip.create({
    data: {
      name: 'TRIP-00113',
      source: 'Pune Ranjangaon MIDC',
      destination: 'Aurangabad Waluj Hub',
      vehicleId: v2.id,
      driverId: d1.id,
      cargoWeight: 24500.0,
      plannedDistance: 212.0,
      state: 'draft',
    }
  });

  await prisma.trip.create({
    data: {
      name: 'TRIP-00114',
      source: 'Bengaluru Bommasandra',
      destination: 'Coimbatore Peelamedu',
      vehicleId: v5.id,
      driverId: d8.id,
      cargoWeight: 17400.0,
      plannedDistance: 345.0,
      state: 'draft',
    }
  });

  await prisma.trip.create({
    data: {
      name: 'TRIP-00115',
      source: 'Howrah Cargo Yard',
      destination: 'Durgapur Steel Park',
      vehicleId: v9.id,
      driverId: d9.id,
      cargoWeight: 1320.0,
      plannedDistance: 172.0,
      state: 'draft',
    }
  });

  // Cancelled Trip (1)
  await prisma.trip.create({
    data: {
      name: 'TRIP-00116',
      source: 'Noida Sector 63 Hub',
      destination: 'Agra Sikandra Depot',
      vehicleId: v7.id,
      driverId: d3.id,
      cargoWeight: 2900.0,
      plannedDistance: 218.0,
      state: 'cancelled',
    }
  });

  // Maintenance Logs (2 active matching v4 & v10, 3 closed history)
  await prisma.maintenance.createMany({
    data: [
      {
        vehicleId: v4.id,
        maintenanceType: 'Transmission Overhaul & Air Brake Calibration',
        cost: 3850.0,
        date: new Date(now - day * 1),
        status: 'active',
        notes: 'Clutch pressure drop flagged during South Corridor inspection. Replacing release bearing & brake chambers.',
      },
      {
        vehicleId: v10.id,
        maintenanceType: 'Leaf Spring Suspension & Injector Service',
        cost: 1120.0,
        date: new Date(now - day * 2),
        status: 'active',
        notes: 'Rear axle bush replacement and common-rail fuel injector cleaning.',
      },
      {
        vehicleId: v1.id,
        maintenanceType: '80,000 km Scheduled Preventive Service',
        cost: 1450.0,
        date: new Date(now - day * 22),
        status: 'closed',
        notes: 'Synthetic oil change, coolant flush, and DPF regeneration completed.',
      },
      {
        vehicleId: v2.id,
        maintenanceType: 'Drive Axle Tire Replacement (6 Units)',
        cost: 2640.0,
        date: new Date(now - day * 30),
        status: 'closed',
        notes: 'Fitted radial highway tires with wheel alignment.',
      },
      {
        vehicleId: v6.id,
        maintenanceType: 'Reefer Compressor & AC Condenser Tune-Up',
        cost: 780.0,
        date: new Date(now - day * 18),
        status: 'closed',
        notes: 'Cold-chain calibration passed at -4°C.',
      },
    ]
  });

  // Fuel Logs (Linked to completed trips + manual logs)
  await prisma.fuelLog.createMany({
    data: [
      { vehicleId: v2.id, tripId: t1.id, liters: 39.2, cost: 62.72, date: new Date(now - day * 14) },
      { vehicleId: v1.id, tripId: t2.id, liters: 132.5, cost: 212.00, date: new Date(now - day * 10) },
      { vehicleId: v7.id, tripId: t3.id, liters: 28.4, cost: 45.44, date: new Date(now - day * 9) },
      { vehicleId: v5.id, tripId: t4.id, liters: 76.0, cost: 121.60, date: new Date(now - day * 6) },
      { vehicleId: v9.id, tripId: t5.id, liters: 10.6, cost: 16.96, date: new Date(now - day * 5) },
      { vehicleId: v11.id, tripId: t6.id, liters: 2.1, cost: 3.36, date: new Date(now - day * 4) },
      { vehicleId: v3.id, tripId: t7.id, liters: 88.5, cost: 141.60, date: new Date(now - day * 2) },
      { vehicleId: v8.id, tripId: t8.id, liters: 33.8, cost: 54.08, date: new Date(now - day * 1) },
      { vehicleId: v1.id, liters: 185.0, cost: 296.00, date: new Date(now - day * 1) },
      { vehicleId: v3.id, liters: 160.0, cost: 256.00, date: new Date(now) },
      { vehicleId: v6.id, liters: 55.0, cost: 88.00, date: new Date(now) },
      { vehicleId: v2.id, liters: 140.0, cost: 224.00, date: new Date(now - day * 3) },
    ]
  });

  // Operational Expenses (Tolls, Permits, Parking, Insurance)
  await prisma.expense.createMany({
    data: [
      { vehicleId: v2.id, expenseType: 'toll', amount: 42.50, date: new Date(now - day * 14) },
      { vehicleId: v1.id, expenseType: 'toll', amount: 118.00, date: new Date(now - day * 10) },
      { vehicleId: v7.id, expenseType: 'toll', amount: 34.00, date: new Date(now - day * 9) },
      { vehicleId: v5.id, expenseType: 'toll', amount: 68.50, date: new Date(now - day * 6) },
      { vehicleId: v1.id, expenseType: 'insurance', amount: 620.00, date: new Date(now - day * 12) },
      { vehicleId: v2.id, expenseType: 'insurance', amount: 740.00, date: new Date(now - day * 12) },
      { vehicleId: v3.id, expenseType: 'other', amount: 95.00, date: new Date(now - day * 3) },
      { vehicleId: v6.id, expenseType: 'parking', amount: 28.00, date: new Date(now - day * 1) },
      { vehicleId: v8.id, expenseType: 'toll', amount: 46.00, date: new Date(now - day * 1) },
      { vehicleId: v4.id, expenseType: 'parking', amount: 55.00, date: new Date(now) },
    ]
  });

  return { seeded: true };
}

/**
 * Thread-safe wrapper so concurrent requests don't double-seed if the DB starts empty.
 */
async function ensureDatabaseSeeded(prisma) {
  if (!seedPromise) {
    seedPromise = seedDatabase(prisma, { forceClean: false }).finally(() => {
      seedPromise = null;
    });
  }
  return seedPromise;
}

module.exports = {
  seedDatabase,
  ensureDatabaseSeeded
};
