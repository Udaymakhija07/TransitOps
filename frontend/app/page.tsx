"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ThemeToggle } from "./components/ThemeToggle";
import { BrandMark } from "./components/BrandMark";
import { StatusBadge } from "./components/StatusBadge";
import { CorridorMap } from "./components/CorridorMap";
import { CommandPalette } from "./components/CommandPalette";
import { VehicleDrawer, TripDrawer, DriverDrawer } from "./components/DetailDrawers";
import {
  getApiBaseUrl,
  formatCurrency,
  formatNumber,
  daysUntil,
  getInitials,
} from "./lib/api";

export default function Home() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [token, setToken] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [activeTab, setActiveTab] = useState("dashboard");
  const [loading, setLoading] = useState(true);
  const [lastSynced, setLastSynced] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // API Data States
  const [kpis, setKpis] = useState<any>({
    active_vehicles: 0,
    available_vehicles: 0,
    in_maintenance: 0,
    active_trips: 0,
    pending_trips: 0,
    drivers_on_duty: 0,
    fleet_utilization: 0,
    recent_trips: [],
  });
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [trips, setTrips] = useState<any[]>([]);
  const [maintenanceLogs, setMaintenanceLogs] = useState<any[]>([]);
  const [complianceAlerts, setComplianceAlerts] = useState<any[]>([]);
  const [fuelLogs, setFuelLogs] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);

  // Sub-tabs & View states
  const [financeSubTab, setFinanceSubTab] = useState("fuel"); // "fuel" | "expenses" | "analytics"
  const [vehicleViewMode, setVehicleViewMode] = useState<"cards" | "table">("cards");

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [financeVehicleFilter, setFinanceVehicleFilter] = useState("all");

  // Modals States
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [showDriverModal, setShowDriverModal] = useState(false);
  const [showTripModal, setShowTripModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [showMaintenanceModal, setShowMaintenanceModal] = useState(false);
  const [showFuelModal, setShowFuelModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [selectedTrip, setSelectedTrip] = useState<any>(null);

  // Command Palette & Inspection Drawers (store IDs so live updates reflect immediately)
  const [commandOpen, setCommandOpen] = useState(false);
  const [inspectedVehicleId, setInspectedVehicleId] = useState<number | null>(null);
  const [inspectedTripId, setInspectedTripId] = useState<number | null>(null);
  const [inspectedDriverId, setInspectedDriverId] = useState<number | null>(null);

  // Form States
  const todayISO = new Date().toISOString().split("T")[0];
  const [vehicleForm, setVehicleForm] = useState({
    name: "",
    registrationNumber: "",
    vehicleType: "van",
    maxLoadCapacity: "",
    odometer: "0",
    acquisitionCost: "0",
    status: "available",
    region: "",
    revenue: "0",
  });
  const [driverForm, setDriverForm] = useState({
    name: "",
    licenseNumber: "",
    licenseCategory: "",
    licenseExpiryDate: "",
    contactNumber: "",
    safetyScore: "100",
    status: "available",
  });
  const [tripForm, setTripForm] = useState({
    source: "",
    destination: "",
    vehicleId: "",
    driverId: "",
    cargoWeight: "",
    plannedDistance: "",
  });
  const [completionForm, setCompletionForm] = useState({
    actualDistance: "",
    fuelConsumed: "",
  });
  const [maintenanceForm, setMaintenanceForm] = useState({
    vehicleId: "",
    maintenanceType: "",
    cost: "",
    date: todayISO,
    status: "active",
    notes: "",
  });
  const [fuelForm, setFuelForm] = useState({
    vehicleId: "",
    tripId: "",
    liters: "",
    cost: "",
    date: todayISO,
  });
  const [expenseForm, setExpenseForm] = useState({
    vehicleId: "",
    expenseType: "toll",
    amount: "",
    date: todayISO,
  });

  const showNotification = (type: "success" | "error", message: string) => {
    if (type === "success") {
      setSuccessMsg(message);
      setTimeout(() => setSuccessMsg(""), 4000);
    } else {
      setErrorMsg(message);
      setTimeout(() => setErrorMsg(""), 5000);
    }
  };

  const getHeaders = (jwtToken?: string) => {
    const activeToken = jwtToken || token;
    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${activeToken}`,
    };
  };

  const fetchData = async (jwtToken?: string) => {
    setLoading(true);
    const activeToken = jwtToken || token;
    if (!activeToken) return;

    const apiBase = getApiBaseUrl();

    try {
      const headers = getHeaders(activeToken);

      const kpisRes = await fetch(`${apiBase}/dashboard/kpis`, { headers });
      if (kpisRes.status === 401 || kpisRes.status === 403) {
        localStorage.removeItem("transitops_token");
        localStorage.removeItem("transitops_user");
        router.push("/login");
        return;
      }
      if (kpisRes.ok) setKpis(await kpisRes.json());

      const [vehRes, drvRes, tripRes, alertsRes, maintRes] = await Promise.all([
        fetch(`${apiBase}/vehicles`, { headers }),
        fetch(`${apiBase}/drivers`, { headers }),
        fetch(`${apiBase}/trips`, { headers }),
        fetch(`${apiBase}/drivers/compliance-alerts`, { headers }),
        fetch(`${apiBase}/maintenance`, { headers }),
      ]);

      if (vehRes.ok) {
        const list = await vehRes.json();
        setVehicles(list);
        if (list.length > 0) {
          const firstId = list[0].id.toString();
          setFuelForm((f) => ({ ...f, vehicleId: f.vehicleId || firstId }));
          setExpenseForm((e) => ({ ...e, vehicleId: e.vehicleId || firstId }));
          setMaintenanceForm((m) => ({ ...m, vehicleId: m.vehicleId || firstId }));
        }
      }
      if (drvRes.ok) setDrivers(await drvRes.json());
      if (tripRes.ok) setTrips(await tripRes.json());
      if (alertsRes.ok) setComplianceAlerts(await alertsRes.json());
      if (maintRes.ok) setMaintenanceLogs(await maintRes.json());

      const userStr = localStorage.getItem("transitops_user");
      const userObj = userStr ? JSON.parse(userStr) : null;
      if (userObj?.role === "manager" || userObj?.role === "analyst") {
        const [fuelRes, expRes] = await Promise.all([
          fetch(`${apiBase}/fuel-logs`, { headers }),
          fetch(`${apiBase}/expenses`, { headers }),
        ]);
        if (fuelRes.ok) setFuelLogs(await fuelRes.json());
        if (expRes.ok) setExpenses(await expRes.json());
      }

      setLastSynced(
        new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      );
    } catch (err) {
      console.error(err);
      showNotification(
        "error",
        "Unable to reach dispatch API server. Please retry sync."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const savedToken = localStorage.getItem("transitops_token");
    const savedUser = localStorage.getItem("transitops_user");

    if (!savedToken || !savedUser) {
      router.push("/login");
      return;
    }

    setToken(savedToken);
    setCurrentUser(JSON.parse(savedUser));
    fetchData(savedToken);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleSignOut = () => {
    localStorage.removeItem("transitops_token");
    localStorage.removeItem("transitops_user");
    router.push("/login");
  };

  // CSV Export Utility
  const handleExportCSV = (data: any[], filename: string) => {
    if (data.length === 0) {
      showNotification("error", "No records available to export.");
      return;
    }

    const cleanData = data.map(
      ({ trips: _t, maintenanceLogs: _m, fuelLogs: _f, expenses: _e, vehicle, driver, trip, ...rest }) => ({
        ...rest,
        vehicleName: vehicle ? vehicle.name : undefined,
        registrationNumber: vehicle ? vehicle.registrationNumber : undefined,
        driverName: driver ? driver.name : undefined,
        tripReference: trip ? trip.name : undefined,
      })
    );

    const headers = Object.keys(cleanData[0]).join(",");
    const rows = cleanData.map((row) =>
      Object.values(row)
        .map((value) => {
          const str =
            value === null || value === undefined
              ? ""
              : String(value).replace(/"/g, '""');
          return str.includes(",") || str.includes("\n") ? `"${str}"` : str;
        })
        .join(",")
    );

    const csvContent =
      "data:text/csv;charset=utf-8," + [headers, ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showNotification("success", `Exported ${filename}`);
  };

  // CRUD Actions
  const handleCreateFuelLog = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        vehicleId: parseInt(fuelForm.vehicleId),
        liters: parseFloat(fuelForm.liters),
        cost: parseFloat(fuelForm.cost),
        date: fuelForm.date,
        tripId: fuelForm.tripId ? parseInt(fuelForm.tripId) : null,
      };
      const res = await fetch(`${getApiBaseUrl()}/fuel-logs`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to log fuel");

      showNotification("success", "Fuel entry recorded.");
      setShowFuelModal(false);
      setFuelForm({
        vehicleId: vehicles[0]?.id?.toString() || "",
        tripId: "",
        liters: "",
        cost: "",
        date: todayISO,
      });
      fetchData();
    } catch (err: any) {
      showNotification("error", err.message);
    }
  };

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        vehicleId: parseInt(expenseForm.vehicleId),
        expenseType: expenseForm.expenseType,
        amount: parseFloat(expenseForm.amount),
        date: expenseForm.date,
      };
      const res = await fetch(`${getApiBaseUrl()}/expenses`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to record expense");

      showNotification("success", "Expense entry recorded.");
      setShowExpenseModal(false);
      setExpenseForm({
        vehicleId: vehicles[0]?.id?.toString() || "",
        expenseType: "toll",
        amount: "",
        date: todayISO,
      });
      fetchData();
    } catch (err: any) {
      showNotification("error", err.message);
    }
  };

  const handleCreateMaintenance = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        vehicleId: parseInt(maintenanceForm.vehicleId),
        maintenanceType: maintenanceForm.maintenanceType,
        cost: parseFloat(maintenanceForm.cost || "0"),
        date: maintenanceForm.date,
        status: maintenanceForm.status,
        notes: maintenanceForm.notes,
      };
      const res = await fetch(`${getApiBaseUrl()}/maintenance`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to log maintenance");

      showNotification("success", "Maintenance work order logged.");
      setShowMaintenanceModal(false);
      setMaintenanceForm({
        vehicleId: vehicles[0]?.id?.toString() || "",
        maintenanceType: "",
        cost: "",
        date: todayISO,
        status: "active",
        notes: "",
      });
      fetchData();
    } catch (err: any) {
      showNotification("error", err.message);
    }
  };

  const handleCloseMaintenance = async (id: number) => {
    try {
      const res = await fetch(`${getApiBaseUrl()}/maintenance/${id}`, {
        method: "PUT",
        headers: getHeaders(),
        body: JSON.stringify({ status: "closed" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to close work order");

      showNotification("success", "Work order closed. Vehicle released to Available.");
      fetchData();
    } catch (err: any) {
      showNotification("error", err.message);
    }
  };

  const handleCreateVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`${getApiBaseUrl()}/vehicles`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(vehicleForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to register vehicle");

      showNotification("success", "Vehicle added to fleet registry.");
      setShowVehicleModal(false);
      setVehicleForm({
        name: "",
        registrationNumber: "",
        vehicleType: "van",
        maxLoadCapacity: "",
        odometer: "0",
        acquisitionCost: "0",
        status: "available",
        region: "",
        revenue: "0",
      });
      fetchData();
    } catch (err: any) {
      showNotification("error", err.message);
    }
  };

  const handleCreateDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`${getApiBaseUrl()}/drivers`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(driverForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add driver");

      showNotification("success", "Driver profile registered.");
      setShowDriverModal(false);
      setDriverForm({
        name: "",
        licenseNumber: "",
        licenseCategory: "",
        licenseExpiryDate: "",
        contactNumber: "",
        safetyScore: "100",
        status: "available",
      });
      fetchData();
    } catch (err: any) {
      showNotification("error", err.message);
    }
  };

  const handleCreateTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`${getApiBaseUrl()}/trips`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(tripForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to plan trip");

      showNotification("success", "Trip draft scheduled.");
      setShowTripModal(false);
      setTripForm({
        source: "",
        destination: "",
        vehicleId: "",
        driverId: "",
        cargoWeight: "",
        plannedDistance: "",
      });
      fetchData();
    } catch (err: any) {
      showNotification("error", err.message);
    }
  };

  const handleDispatchTrip = async (tripId: number) => {
    try {
      const res = await fetch(`${getApiBaseUrl()}/trips/${tripId}/dispatch`, {
        method: "POST",
        headers: getHeaders(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to dispatch trip");

      showNotification("success", "Trip dispatched onto route.");
      fetchData();
    } catch (err: any) {
      showNotification("error", err.message);
    }
  };

  const handleCompleteTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTrip) return;
    try {
      const res = await fetch(`${getApiBaseUrl()}/trips/${selectedTrip.id}/complete`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(completionForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to complete trip");

      showNotification("success", "Trip completed and fuel log recorded.");
      setShowCompleteModal(false);
      setCompletionForm({ actualDistance: "", fuelConsumed: "" });
      setSelectedTrip(null);
      fetchData();
    } catch (err: any) {
      showNotification("error", err.message);
    }
  };

  const handleCancelTrip = async (tripId: number) => {
    if (!confirm("Cancel this trip order?")) return;
    try {
      const res = await fetch(`${getApiBaseUrl()}/trips/${tripId}/cancel`, {
        method: "POST",
        headers: getHeaders(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to cancel trip");

      showNotification("success", "Trip cancelled.");
      fetchData();
    } catch (err: any) {
      showNotification("error", err.message);
    }
  };

  const handleDeleteVehicle = async (id: number) => {
    if (!confirm("Remove this vehicle from the registry?")) return;
    try {
      const res = await fetch(`${getApiBaseUrl()}/vehicles/${id}`, {
        method: "DELETE",
        headers: getHeaders(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to remove vehicle");

      showNotification("success", "Vehicle removed.");
      fetchData();
    } catch (err: any) {
      showNotification("error", err.message);
    }
  };

  const handleDeleteDriver = async (id: number) => {
    if (!confirm("Delete this driver profile?")) return;
    try {
      const res = await fetch(`${getApiBaseUrl()}/drivers/${id}`, {
        method: "DELETE",
        headers: getHeaders(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete driver");

      showNotification("success", "Driver removed.");
      fetchData();
    } catch (err: any) {
      showNotification("error", err.message);
    }
  };

  const handleUpdateVehicleStatus = async (id: number, status: string) => {
    try {
      const res = await fetch(`${getApiBaseUrl()}/vehicles/${id}/status`, {
        method: "PATCH",
        headers: getHeaders(),
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update vehicle status");
      showNotification("success", `Vehicle status updated to ${status.replace("_", " ")}.`);
      fetchData();
    } catch (err: any) {
      showNotification("error", err.message);
    }
  };

  const handleRenewDriverLicense = async (id: number) => {
    try {
      const twoYears = new Date(Date.now() + 1000 * 60 * 60 * 24 * 730).toISOString();
      const res = await fetch(`${getApiBaseUrl()}/drivers/${id}`, {
        method: "PATCH",
        headers: getHeaders(),
        body: JSON.stringify({ licenseExpiryDate: twoYears }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to renew license");
      showNotification("success", "Commercial license renewed for +2 years.");
      fetchData();
    } catch (err: any) {
      showNotification("error", err.message);
    }
  };

  const handleUpdateDriverStatus = async (id: number, status: string) => {
    try {
      const res = await fetch(`${getApiBaseUrl()}/drivers/${id}`, {
        method: "PATCH",
        headers: getHeaders(),
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update driver status");
      showNotification("success", `Driver status set to ${status.replace("_", " ")}.`);
      fetchData();
    } catch (err: any) {
      showNotification("error", err.message);
    }
  };

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setSearchQuery("");
    setStatusFilter("all");
    setTypeFilter("all");
    setFinanceVehicleFilter("all");
    setMobileNavOpen(false);
  };

  // Computed Aggregates
  const totalVehiclesCount = vehicles.length;
  const availableCount = vehicles.filter((v) => v.status === "available").length;
  const onTripCount = vehicles.filter((v) => v.status === "on_trip").length;
  const inShopCount = vehicles.filter((v) => v.status === "in_shop").length;
  const retiredCount = vehicles.filter((v) => v.status === "retired").length;
  const totalCapacityKg = vehicles
    .filter((v) => v.status !== "retired")
    .reduce((sum, v) => sum + (v.maxLoadCapacity || 0), 0);

  const openMaintOrders = maintenanceLogs.filter((m) => m.status === "active");
  const openMaintCost = openMaintOrders.reduce((s, m) => s + (m.cost || 0), 0);

  const avgFleetEfficiency = useMemo(() => {
    const completed = trips.filter(
      (t) => t.state === "completed" && t.actualDistance > 0 && t.fuelConsumed > 0
    );
    if (completed.length === 0) return null;
    const dist = completed.reduce((s, t) => s + t.actualDistance, 0);
    const fuel = completed.reduce((s, t) => s + t.fuelConsumed, 0);
    return fuel > 0 ? dist / fuel : null;
  }, [trips]);

  const filteredVehicles = useMemo(() => {
    return vehicles.filter((v) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        v.name.toLowerCase().includes(q) ||
        v.registrationNumber.toLowerCase().includes(q) ||
        (v.region && v.region.toLowerCase().includes(q));
      const matchesStatus = statusFilter === "all" || v.status === statusFilter;
      const matchesType = typeFilter === "all" || v.vehicleType === typeFilter;
      return matchesSearch && matchesStatus && matchesType;
    });
  }, [vehicles, searchQuery, statusFilter, typeFilter]);

  const filteredDrivers = useMemo(() => {
    return drivers.filter((d) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        d.name.toLowerCase().includes(q) ||
        d.licenseNumber.toLowerCase().includes(q);
      if (statusFilter === "expiring") {
        const rem = daysUntil(d.licenseExpiryDate);
        return matchesSearch && rem <= 15 && rem >= 0;
      }
      const matchesStatus = statusFilter === "all" || d.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [drivers, searchQuery, statusFilter]);

  const filteredTrips = useMemo(() => {
    return trips.filter((t) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        t.name.toLowerCase().includes(q) ||
        t.source.toLowerCase().includes(q) ||
        t.destination.toLowerCase().includes(q) ||
        (t.vehicle?.name && t.vehicle.name.toLowerCase().includes(q)) ||
        (t.driver?.name && t.driver.name.toLowerCase().includes(q));
      const matchesStatus = statusFilter === "all" || t.state === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [trips, searchQuery, statusFilter]);

  const filteredMaintenance = useMemo(() => {
    return maintenanceLogs.filter((m) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        m.maintenanceType.toLowerCase().includes(q) ||
        (m.vehicle?.name && m.vehicle.name.toLowerCase().includes(q)) ||
        (m.vehicle?.registrationNumber &&
          m.vehicle.registrationNumber.toLowerCase().includes(q));
      const matchesStatus = statusFilter === "all" || m.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [maintenanceLogs, searchQuery, statusFilter]);

  const filteredFuelLogs = useMemo(() => {
    return fuelLogs.filter(
      (l) =>
        financeVehicleFilter === "all" ||
        String(l.vehicleId) === financeVehicleFilter
    );
  }, [fuelLogs, financeVehicleFilter]);

  const filteredExpenses = useMemo(() => {
    return expenses.filter(
      (e) =>
        financeVehicleFilter === "all" ||
        String(e.vehicleId) === financeVehicleFilter
    );
  }, [expenses, financeVehicleFilter]);

  if (!currentUser) {
    return (
      <div
        className="min-h-screen flex items-center justify-center text-sm font-medium"
        style={{ background: "var(--bg-base)", color: "var(--text-muted)" }}
      >
        <div className="flex items-center gap-2.5">
          <svg
            className="w-4 h-4 animate-spin"
            style={{ color: "var(--accent)" }}
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Loading dispatch console...
        </div>
      </div>
    );
  }

  const isFinancialRole =
    currentUser.role === "manager" || currentUser.role === "analyst";

  const isTabAllowed = (tab: string) => {
    if (currentUser.role === "driver") {
      return tab === "dashboard" || tab === "trips";
    }
    if (currentUser.role === "dispatcher") {
      return (
        tab === "dashboard" ||
        tab === "trips" ||
        tab === "vehicles" ||
        tab === "drivers"
      );
    }
    if (currentUser.role === "safety") {
      return (
        tab === "dashboard" ||
        tab === "drivers" ||
        tab === "vehicles" ||
        tab === "maintenance"
      );
    }
    if (tab === "finance") {
      return isFinancialRole;
    }
    return true;
  };

  const navSections = [
    {
      title: "Operations",
      items: [
        {
          id: "dashboard",
          label: "Overview",
          icon: (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.8"
              d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
            />
          ),
        },
        {
          id: "trips",
          label: "Trips & Dispatch",
          count: trips.filter((t) => t.state === "dispatched").length || undefined,
          icon: (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.8"
              d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
            />
          ),
        },
        {
          id: "vehicles",
          label: "Fleet Registry",
          icon: (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.8"
              d="M3 7h11v9H3zM14 10h4l3 3v3h-7v-6zM7.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM17.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"
            />
          ),
        },
      ],
    },
    {
      title: "Compliance & Cost",
      items: [
        {
          id: "drivers",
          label: "Drivers & Safety",
          count: complianceAlerts.length || undefined,
          alertBadge: complianceAlerts.length > 0,
          icon: (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.8"
              d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
            />
          ),
        },
        {
          id: "maintenance",
          label: "Maintenance Shop",
          count: openMaintOrders.length || undefined,
          icon: (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.8"
              d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
            />
          ),
        },
        {
          id: "finance",
          label: "Finance & Ledger",
          icon: (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.8"
              d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z"
            />
          ),
        },
      ],
    },
  ];

  const pageMeta: Record<string, { title: string; subtitle: string }> = {
    dashboard: {
      title: "Operations Overview",
      subtitle: "Live corridor activity, vehicle utilization, and dispatch queue",
    },
    vehicles: {
      title: "Fleet Registry",
      subtitle: `${totalVehiclesCount} commercial units across 4 operating corridors`,
    },
    drivers: {
      title: "Drivers & Compliance",
      subtitle: "Commercial license tracking, safety telemetry, and duty availability",
    },
    trips: {
      title: "Trips & Dispatch Board",
      subtitle: "Route scheduling, cargo capacity checks, and mileage completion",
    },
    maintenance: {
      title: "Maintenance Shop",
      subtitle: "Active repair work orders and preventive service ledger",
    },
    finance: {
      title: "Finance & Cost Ledger",
      subtitle: "Fuel receipts, toll/insurance expenses, and vehicle unit economics",
    },
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    background: "var(--bg-base)",
    border: "1px solid var(--border-default)",
    borderRadius: "7px",
    padding: "8px 12px",
    color: "var(--text-primary)",
    fontSize: "13px",
    outline: "none",
    marginTop: "5px",
  };

  const labelStyle: React.CSSProperties = {
    display: "block",
    fontSize: "11px",
    fontWeight: 600,
    textTransform: "uppercase",
    letterSpacing: "0.05em",
    color: "var(--text-muted)",
  };

  const renderSidebarContent = () => (
    <>
      <div>
        {/* Brand Header */}
        <div
          className="px-5 py-4 flex items-center justify-between"
          style={{ borderBottom: "1px solid var(--border-sidebar)" }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandMark size={30} />
            <div className="min-w-0">
              <div className="text-sm font-bold tracking-tight text-white truncate">
                TransitOps
              </div>
              <div className="font-mono text-[10px] tracking-wider" style={{ color: "var(--text-sidebar)" }}>
                DISPATCH CONSOLE
              </div>
            </div>
          </div>
          <button
            type="button"
            className="lg:hidden p-1 text-zinc-400 hover:text-white"
            onClick={() => setMobileNavOpen(false)}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="p-3 space-y-5">
          {navSections.map((section) => {
            const visibleItems = section.items.filter((i) => isTabAllowed(i.id));
            if (visibleItems.length === 0) return null;
            return (
              <div key={section.title}>
                <div
                  className="px-3 mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest"
                  style={{ color: "#686f7d" }}
                >
                  {section.title}
                </div>
                <div className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleTabChange(item.id)}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-[13px] transition-colors cursor-pointer"
                        style={{
                          background: isActive ? "var(--bg-sidebar-active)" : "transparent",
                          color: isActive ? "var(--text-sidebar-hi)" : "var(--text-sidebar)",
                          fontWeight: isActive ? 600 : 500,
                          border: "none",
                        }}
                        onMouseEnter={(e) => {
                          if (!isActive) e.currentTarget.style.background = "var(--bg-sidebar-hover)";
                        }}
                        onMouseLeave={(e) => {
                          if (!isActive) e.currentTarget.style.background = "transparent";
                        }}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span
                            style={{
                              width: "3px",
                              height: "14px",
                              borderRadius: "2px",
                              background: isActive ? "var(--accent)" : "transparent",
                              marginLeft: "-6px",
                              flexShrink: 0,
                            }}
                          />
                          <svg
                            className="w-4 h-4 shrink-0"
                            fill="none"
                            stroke={isActive ? "var(--accent)" : "currentColor"}
                            viewBox="0 0 24 24"
                          >
                            {item.icon}
                          </svg>
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.count !== undefined && (
                          <span
                            className="font-mono text-[10px] px-1.5 py-0.5 rounded font-semibold"
                            style={{
                              background: (item as any).alertBadge
                                ? "rgba(245, 158, 11, 0.16)"
                                : "rgba(255, 255, 255, 0.08)",
                              color: (item as any).alertBadge ? "#fbbf24" : "#d4d4d8",
                            }}
                          >
                            {item.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
      </div>

      {/* User Footer */}
      <div
        className="p-3.5"
        style={{ borderTop: "1px solid var(--border-sidebar)" }}
      >
        <div
          className="p-2.5 rounded-lg flex items-center gap-2.5 mb-2.5"
          style={{ background: "var(--bg-sidebar-hover)" }}
        >
          <div
            className="w-8 h-8 rounded-md flex items-center justify-center font-mono text-xs font-bold shrink-0"
            style={{ background: "var(--accent)", color: "#ffffff" }}
          >
            {getInitials(currentUser.name)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-white truncate">
              {currentUser.name}
            </div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-400 truncate">
              {currentUser.role}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-medium cursor-pointer transition-colors"
          style={{
            background: "transparent",
            color: "var(--text-sidebar)",
            border: "1px solid var(--border-sidebar)",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "rgba(190, 18, 60, 0.14)";
            e.currentTarget.style.color = "#fda4af";
            e.currentTarget.style.borderColor = "rgba(190, 18, 60, 0.35)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "transparent";
            e.currentTarget.style.color = "var(--text-sidebar)";
            e.currentTarget.style.borderColor = "var(--border-sidebar)";
          }}
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          Sign Out
        </button>
      </div>
    </>
  );

  // Determine Header Primary CTA
  const getPrimaryCTA = () => {
    if (activeTab === "vehicles" && currentUser.role === "manager") {
      return { label: "Register Vehicle", onClick: () => setShowVehicleModal(true) };
    }
    if (activeTab === "drivers" && (currentUser.role === "manager" || currentUser.role === "safety")) {
      return { label: "Add Driver", onClick: () => setShowDriverModal(true) };
    }
    if (activeTab === "maintenance" && isFinancialRole) {
      return { label: "Log Service Order", onClick: () => setShowMaintenanceModal(true) };
    }
    if (activeTab === "finance" && isFinancialRole) {
      return financeSubTab === "expenses"
        ? { label: "Log Expense", onClick: () => setShowExpenseModal(true) }
        : { label: "Log Fuel", onClick: () => setShowFuelModal(true) };
    }
    if (
      (activeTab === "dashboard" || activeTab === "trips") &&
      currentUser.role !== "safety" &&
      currentUser.role !== "analyst"
    ) {
      return { label: "Plan Trip", onClick: () => setShowTripModal(true) };
    }
    return null;
  };

  const primaryCTA = getPrimaryCTA();
  const currentMeta = pageMeta[activeTab] || pageMeta.dashboard;

  return (
    <div
      className="flex h-screen overflow-hidden"
      style={{ background: "var(--bg-base)", color: "var(--text-primary)" }}
    >
      {/* Toast Notifications */}
      {errorMsg && (
        <div
          className="fixed top-4 right-4 z-50 flex items-center gap-2.5 px-4 py-3 rounded-lg text-xs font-semibold animate-fade-in"
          style={{
            background: "var(--bg-surface)",
            border: "1px solid rgba(190, 18, 60, 0.4)",
            color: "var(--status-danger)",
            boxShadow: "var(--modal-shadow)",
          }}
        >
          <span className="w-2 h-2 rounded-full" style={{ background: "var(--status-danger)" }} />
          {errorMsg}
        </div>
      )}
      {successMsg && (
        <div
          className="fixed top-4 right-4 z-50 flex items-center gap-2.5 px-4 py-3 rounded-lg text-xs font-semibold animate-fade-in"
          style={{
            background: "var(--bg-surface)",
            border: "1px solid rgba(15, 118, 110, 0.4)",
            color: "var(--status-success)",
            boxShadow: "var(--modal-shadow)",
          }}
        >
          <span className="w-2 h-2 rounded-full" style={{ background: "var(--status-success)" }} />
          {successMsg}
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside
        className="hidden lg:flex flex-col justify-between shrink-0"
        style={{
          width: "248px",
          minWidth: "248px",
          background: "var(--bg-sidebar)",
          borderRight: "1px solid var(--border-sidebar)",
        }}
      >
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          style={{ background: "var(--overlay-bg)" }}
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className="w-[260px] h-full flex flex-col justify-between"
            style={{ background: "var(--bg-sidebar)" }}
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Workspace */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Bar */}
        <header
          className="flex items-center justify-between px-4 sm:px-7 py-3 gap-4 shrink-0"
          style={{
            background: "var(--bg-surface)",
            borderBottom: "1px solid var(--border-subtle)",
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              className="lg:hidden p-1.5 rounded-md cursor-pointer"
              style={{
                background: "var(--bg-elevated)",
                border: "1px solid var(--border-default)",
                color: "var(--text-primary)",
              }}
              onClick={() => setMobileNavOpen(true)}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h1 className="text-base sm:text-lg font-bold tracking-tight truncate" style={{ color: "var(--text-primary)" }}>
                  {currentMeta.title}
                </h1>
                {loading && (
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded" style={{ background: "var(--bg-elevated)", color: "var(--text-muted)" }}>
                    SYNCING...
                  </span>
                )}
              </div>
              <p className="text-xs truncate hidden sm:block" style={{ color: "var(--text-muted)" }}>
                {currentMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="hidden md:flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs cursor-pointer"
              style={{
                background: "var(--bg-elevated)",
                color: "var(--text-muted)",
                border: "1px solid var(--border-default)",
              }}
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <span>Search...</span>
              <span className="font-mono text-[10px] px-1 py-0.2 rounded" style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}>
                ⌘K
              </span>
            </button>

            {lastSynced && (
              <span className="hidden xl:inline-flex items-center gap-1.5 font-mono text-[11px] mr-1" style={{ color: "var(--text-muted)" }}>
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: "var(--status-success)" }} />
                {lastSynced}
              </span>
            )}

            <ThemeToggle />

            <button
              type="button"
              onClick={() => fetchData()}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
              style={{
                background: "var(--bg-surface)",
                color: "var(--text-secondary)",
                border: "1px solid var(--border-default)",
              }}
            >
              <svg className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 8H18.2M4 9h5v5" />
              </svg>
              <span className="hidden sm:inline">Refresh</span>
            </button>

            {(activeTab === "vehicles" || activeTab === "drivers" || activeTab === "trips") && (
              <button
                type="button"
                onClick={() => {
                  if (activeTab === "vehicles") handleExportCSV(vehicles, "transitops_vehicles.csv");
                  else if (activeTab === "drivers") handleExportCSV(drivers, "transitops_drivers.csv");
                  else handleExportCSV(trips, "transitops_trips.csv");
                }}
                className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                style={{
                  background: "var(--bg-surface)",
                  color: "var(--text-secondary)",
                  border: "1px solid var(--border-default)",
                }}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Export CSV
              </button>
            )}

            {primaryCTA && (
              <button
                type="button"
                onClick={primaryCTA.onClick}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                style={{
                  background: "var(--accent)",
                  color: "#ffffff",
                  border: "none",
                }}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M12 4v16m8-8H4" />
                </svg>
                {primaryCTA.label}
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-7 space-y-6">
          {/* Compact Compliance Strip */}
          {complianceAlerts.length > 0 &&
            (currentUser.role === "manager" || currentUser.role === "safety") &&
            activeTab === "dashboard" && (
              <div
                className="px-4 py-3 rounded-lg flex flex-wrap items-center justify-between gap-3"
                style={{
                  background: "rgba(180, 83, 9, 0.08)",
                  border: "1px solid rgba(180, 83, 9, 0.25)",
                }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <svg className="w-4 h-4 shrink-0" style={{ color: "var(--status-warning)" }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  <div className="text-xs" style={{ color: "var(--text-primary)" }}>
                    <strong>{complianceAlerts.length} commercial license(s)</strong> expiring within 15 days:{" "}
                    <span style={{ color: "var(--text-secondary)" }}>
                      {complianceAlerts.map((a) => `${a.driverName} (${daysUntil(a.expiryDate)}d)`).join(", ")}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("drivers");
                    setSearchQuery("");
                    setStatusFilter("expiring");
                  }}
                  className="px-3 py-1 rounded-md text-xs font-semibold cursor-pointer"
                  style={{
                    background: "var(--bg-surface)",
                    color: "var(--status-warning)",
                    border: "1px solid rgba(180, 83, 9, 0.3)",
                  }}
                >
                  Review Expiring
                </button>
              </div>
            )}

          {/* ============================================================
              TAB 1: OPERATIONS OVERVIEW
              ============================================================ */}
          {activeTab === "dashboard" && (
            <div className="space-y-6 animate-fade-in">
              {/* Top KPI Strip */}
              {currentUser.role !== "driver" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  <div className="ops-card p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
                        Active Fleet Units
                      </span>
                      <span className="font-mono text-[11px] px-1.5 py-0.5 rounded" style={{ background: "var(--bg-elevated)", color: "var(--text-secondary)" }}>
                        {(totalCapacityKg / 1000).toFixed(1)}t cap
                      </span>
                    </div>
                    <div className="mt-3 flex items-baseline gap-2">
                      <span className="text-3xl font-extrabold tabular-nums" style={{ color: "var(--text-primary)" }}>
                        {kpis.active_vehicles}
                      </span>
                      <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                        of {totalVehiclesCount} registered
                      </span>
                    </div>
                    <div className="mt-3 pt-3 text-xs flex items-center gap-3" style={{ borderTop: "1px solid var(--border-subtle)", color: "var(--text-secondary)" }}>
                      <span><strong>{availableCount}</strong> ready</span>
                      <span>·</span>
                      <span><strong>{onTripCount}</strong> on route</span>
                      <span>·</span>
                      <span><strong>{inShopCount}</strong> in shop</span>
                    </div>
                  </div>

                  <div className="ops-card p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
                        Fleet Utilization
                      </span>
                      <span className="font-mono text-[11px]" style={{ color: "var(--status-info)" }}>
                        DISPATCHED
                      </span>
                    </div>
                    <div className="mt-3 flex items-baseline gap-2">
                      <span className="text-3xl font-extrabold tabular-nums" style={{ color: "var(--text-primary)" }}>
                        {kpis.fleet_utilization.toFixed(1)}%
                      </span>
                      <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                        active load rate
                      </span>
                    </div>
                    <div className="mt-3 pt-3" style={{ borderTop: "1px solid var(--border-subtle)" }}>
                      <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: "var(--bg-elevated)" }}>
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${Math.min(100, kpis.fleet_utilization)}%`, background: "var(--accent)" }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="ops-card p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
                        {isFinancialRole ? "Open Maintenance" : "Trip Queue"}
                      </span>
                      <span className="font-mono text-[11px]" style={{ color: "var(--status-warning)" }}>
                        {isFinancialRole ? `${openMaintOrders.length} ORDERS` : `${kpis.pending_trips} DRAFT`}
                      </span>
                    </div>
                    <div className="mt-3 flex items-baseline gap-2">
                      <span className="text-3xl font-extrabold tabular-nums" style={{ color: "var(--text-primary)" }}>
                        {isFinancialRole ? formatCurrency(openMaintCost) : kpis.active_trips}
                      </span>
                    </div>
                    <div className="mt-3 pt-3 text-xs" style={{ borderTop: "1px solid var(--border-subtle)", color: "var(--text-secondary)" }}>
                      {isFinancialRole
                        ? `${kpis.in_maintenance} unit(s) currently in repair bay`
                        : `${kpis.pending_trips} draft trip(s) waiting dispatch`}
                    </div>
                  </div>

                  <div className="ops-card p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
                        Completed Deliveries
                      </span>
                      <span className="font-mono text-[11px]" style={{ color: "var(--status-success)" }}>
                        {avgFleetEfficiency ? `${avgFleetEfficiency.toFixed(1)} km/L` : "LOGGED"}
                      </span>
                    </div>
                    <div className="mt-3 flex items-baseline gap-2">
                      <span className="text-3xl font-extrabold tabular-nums" style={{ color: "var(--text-primary)" }}>
                        {trips.filter((t) => t.state === "completed").length}
                      </span>
                      <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                        of {trips.length} total trips
                      </span>
                    </div>
                    <div className="mt-3 pt-3 text-xs" style={{ borderTop: "1px solid var(--border-subtle)", color: "var(--text-secondary)" }}>
                      {formatNumber(
                        trips
                          .filter((t) => t.state === "completed")
                          .reduce((s, t) => s + (t.actualDistance || 0), 0)
                      )}{" "}
                      km logged across corridors
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
                  <div className="ops-card p-5">
                    <div className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
                      Active Assigned Trips
                    </div>
                    <div className="text-3xl font-extrabold mt-2 tabular-nums" style={{ color: "var(--accent)" }}>
                      {kpis.active_trips}
                    </div>
                  </div>
                  <div className="ops-card p-5">
                    <div className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
                      Scheduled Drafts
                    </div>
                    <div className="text-3xl font-extrabold mt-2 tabular-nums" style={{ color: "var(--text-primary)" }}>
                      {kpis.pending_trips}
                    </div>
                  </div>
                </div>
              )}

              {/* Row 2: Interactive Corridor Map + Fleet Allocation */}
              {currentUser.role !== "driver" && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-7">
                    <CorridorMap
                      trips={trips}
                      onSelectTrip={(t) => setInspectedTripId(t.id)}
                    />
                  </div>

                  {/* Fleet Availability Breakdown (5 cols) */}
                  <div className="ops-card p-6 lg:col-span-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
                          Fleet Status Allocation
                        </h3>
                        <span className="font-mono text-xs" style={{ color: "var(--text-muted)" }}>
                          {totalVehiclesCount} UNITS
                        </span>
                      </div>

                      {/* Multi-segment bar */}
                      <div className="w-full h-3 rounded-md overflow-hidden flex gap-0.5 mb-6" style={{ background: "var(--bg-elevated)" }}>
                        {totalVehiclesCount > 0 && (
                          <>
                            <div style={{ width: `${(availableCount / totalVehiclesCount) * 100}%`, background: "#0f766e" }} title={`Available: ${availableCount}`} />
                            <div style={{ width: `${(onTripCount / totalVehiclesCount) * 100}%`, background: "#1d4ed8" }} title={`On Route: ${onTripCount}`} />
                            <div style={{ width: `${(inShopCount / totalVehiclesCount) * 100}%`, background: "#b45309" }} title={`In Shop: ${inShopCount}`} />
                            <div style={{ width: `${(retiredCount / totalVehiclesCount) * 100}%`, background: "#94a3b8" }} title={`Retired: ${retiredCount}`} />
                          </>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        {[
                          { label: "Available", count: availableCount, color: "#0f766e", sub: "Ready for dispatch" },
                          { label: "On Route", count: onTripCount, color: "#1d4ed8", sub: "Active corridors" },
                          { label: "In Shop", count: inShopCount, color: "#b45309", sub: "Repair bay" },
                          { label: "Retired", count: retiredCount, color: "#94a3b8", sub: "Decommissioned" },
                        ].map((s) => (
                          <div
                            key={s.label}
                            className="p-3 rounded-lg"
                            style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}
                          >
                            <div className="flex items-center justify-between">
                              <span className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: "var(--text-secondary)" }}>
                                <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
                                {s.label}
                              </span>
                              <span className="font-mono text-sm font-bold tabular-nums" style={{ color: "var(--text-primary)" }}>
                                {s.count}
                              </span>
                            </div>
                            <div className="text-[11px] mt-1" style={{ color: "var(--text-muted)" }}>
                              {s.sub}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-5 pt-4 flex items-center justify-between text-xs" style={{ borderTop: "1px solid var(--border-subtle)", color: "var(--text-muted)" }}>
                      <span>Drivers on duty</span>
                      <span className="font-mono font-semibold" style={{ color: "var(--text-primary)" }}>
                        {drivers.filter((d) => d.status === "on_trip").length} active · {drivers.filter((d) => d.status === "available").length} standby
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Row 3: Financial Unit Spend OR Active Dispatched Corridors */}
              {currentUser.role !== "driver" && isFinancialRole && (
                <div className="ops-card p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                    <div>
                      <h3 className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
                        Unit Operating Spend &amp; ROI (Click unit to inspect P&amp;L)
                      </h3>
                      <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                        Fuel, repair orders, and toll expenses against vehicle revenue
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-[11px]" style={{ color: "var(--text-muted)" }}>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm" style={{ background: "#1d4ed8" }} />Fuel</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm" style={{ background: "#b45309" }} />Maint.</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm" style={{ background: "#64748b" }} />Tolls/Other</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                    {[...vehicles]
                      .sort((a, b) => (b.total_operational_cost || 0) - (a.total_operational_cost || 0))
                      .slice(0, 6)
                      .map((v) => {
                        const fuel = v.total_fuel_cost || 0;
                        const maint = v.total_maintenance_cost || 0;
                        const other = v.total_other_cost || 0;
                        const total = v.total_operational_cost || 0;
                        const maxOp = Math.max(
                          ...vehicles.map((x) => x.total_operational_cost || 0),
                          100
                        );
                        return (
                          <div
                            key={v.id}
                            onClick={() => setInspectedVehicleId(v.id)}
                            className="space-y-1.5 p-2 -m-2 rounded-lg cursor-pointer transition-colors"
                            onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-elevated)")}
                            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                          >
                            <div className="flex items-center justify-between text-xs gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="font-semibold truncate" style={{ color: "var(--text-primary)" }}>
                                  {v.name}
                                </span>
                                <span className="plate-chip hidden sm:inline-flex">{v.registrationNumber}</span>
                              </div>
                              <div className="flex items-center gap-3 shrink-0 font-mono">
                                <span
                                  className="text-[11px] font-semibold"
                                  style={{ color: (v.roi || 0) >= 0 ? "var(--status-success)" : "var(--status-danger)" }}
                                >
                                  {(v.roi || 0) >= 0 ? "+" : ""}
                                  {(v.roi || 0).toFixed(1)}% ROI
                                </span>
                                <span className="font-bold tabular-nums" style={{ color: "var(--text-primary)" }}>
                                  {formatCurrency(total)}
                                </span>
                              </div>
                            </div>
                            <div className="w-full h-2.5 rounded overflow-hidden flex" style={{ background: "var(--bg-elevated)" }}>
                              <div style={{ width: `${(fuel / maxOp) * 100}%`, background: "#1d4ed8" }} title={`Fuel: ${formatCurrency(fuel)}`} />
                              <div style={{ width: `${(maint / maxOp) * 100}%`, background: "#b45309" }} title={`Maintenance: ${formatCurrency(maint)}`} />
                              <div style={{ width: `${(other / maxOp) * 100}%`, background: "#64748b" }} title={`Tolls/Other: ${formatCurrency(other)}`} />
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* Recent Trip Operations Table */}
              <div className="ops-card overflow-hidden">
                <div
                  className="px-5 py-4 flex items-center justify-between"
                  style={{ borderBottom: "1px solid var(--border-subtle)" }}
                >
                  <div>
                    <h3 className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
                      {currentUser.role === "driver" ? "My Assigned Trips" : "Recent Dispatch Ledger"}
                    </h3>
                  </div>
                  {isTabAllowed("trips") && (
                    <button
                      type="button"
                      onClick={() => handleTabChange("trips")}
                      className="text-xs font-semibold cursor-pointer"
                      style={{ color: "var(--accent)", background: "none", border: "none" }}
                    >
                      Open Dispatch Board →
                    </button>
                  )}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr style={{ background: "var(--bg-elevated)", borderBottom: "1px solid var(--border-subtle)" }}>
                        {["Trip ID", "Corridor", "Vehicle", "Driver", "Load", "Distance", "Status", "Actions"].map((h) => (
                          <th key={h} className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
                      {kpis.recent_trips.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="text-center py-10 text-sm" style={{ color: "var(--text-muted)" }}>
                            No trips recorded yet.
                          </td>
                        </tr>
                      ) : (
                        kpis.recent_trips.map((trip: any) => (
                          <tr
                            key={trip.id}
                            onClick={() => setInspectedTripId(trip.id)}
                            className="cursor-pointer transition-colors"
                            style={{ borderBottom: "1px solid var(--border-subtle)" }}
                            onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-elevated)")}
                            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                          >
                            <td className="px-4 py-3.5 font-mono text-xs font-bold whitespace-nowrap" style={{ color: "var(--text-primary)" }}>
                              {trip.name}
                            </td>
                            <td className="px-4 py-3.5 text-xs">
                              <div className="font-medium" style={{ color: "var(--text-primary)" }}>
                                {trip.source}
                              </div>
                              <div style={{ color: "var(--text-muted)" }}>→ {trip.destination}</div>
                            </td>
                            <td className="px-4 py-3.5 text-xs">
                              <div className="font-medium" style={{ color: "var(--text-secondary)" }}>
                                {trip.vehicle?.name || "—"}
                              </div>
                              {trip.vehicle?.registrationNumber && (
                                <div className="font-mono text-[10px]" style={{ color: "var(--text-muted)" }}>
                                  {trip.vehicle.registrationNumber}
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-xs" style={{ color: "var(--text-secondary)" }}>
                              {trip.driver?.name || "—"}
                            </td>
                            <td className="px-4 py-3.5 font-mono text-xs tabular-nums" style={{ color: "var(--text-secondary)" }}>
                              {formatNumber(trip.cargoWeight)} kg
                            </td>
                            <td className="px-4 py-3.5 font-mono text-xs tabular-nums" style={{ color: "var(--text-secondary)" }}>
                              {trip.actualDistance ? `${trip.actualDistance} km` : `${trip.plannedDistance} km (est)`}
                            </td>
                            <td className="px-4 py-3.5">
                              <StatusBadge status={trip.state} />
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                                {trip.state === "draft" && currentUser.role !== "safety" && currentUser.role !== "analyst" && (
                                  <button
                                    type="button"
                                    onClick={() => handleDispatchTrip(trip.id)}
                                    className="px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer"
                                    style={{ background: "var(--accent-soft)", color: "var(--accent)", border: "1px solid var(--accent-border)" }}
                                  >
                                    Dispatch
                                  </button>
                                )}
                                {trip.state === "dispatched" && currentUser.role !== "safety" && currentUser.role !== "analyst" && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedTrip(trip);
                                      setCompletionForm({ actualDistance: String(trip.plannedDistance || ""), fuelConsumed: "" });
                                      setShowCompleteModal(true);
                                    }}
                                    className="px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer"
                                    style={{ background: "rgba(15, 118, 110, 0.1)", color: "var(--status-success)", border: "1px solid rgba(15, 118, 110, 0.25)" }}
                                  >
                                    Complete
                                  </button>
                                )}
                                {(trip.state === "draft" || trip.state === "dispatched") && currentUser.role !== "safety" && currentUser.role !== "analyst" && (
                                  <button
                                    type="button"
                                    onClick={() => handleCancelTrip(trip.id)}
                                    className="px-2 py-1 rounded text-[11px] font-medium cursor-pointer"
                                    style={{ background: "var(--bg-elevated)", color: "var(--text-muted)", border: "1px solid var(--border-default)" }}
                                  >
                                    Cancel
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================
              TAB 2: FLEET REGISTRY
              ============================================================ */}
          {activeTab === "vehicles" && (
            <div className="space-y-5 animate-fade-in">
              {/* Filter Bar */}
              <div className="ops-card p-4 flex flex-wrap gap-3 items-center justify-between">
                <div className="flex flex-wrap gap-2.5 flex-1 min-w-[260px]">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search vehicle model, plate number, or corridor..."
                    style={{ ...inputStyle, flex: 1, minWidth: "200px", marginTop: 0 }}
                  />
                  <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ ...inputStyle, width: "150px", marginTop: 0 }}>
                    <option value="all">All Statuses</option>
                    <option value="available">Available</option>
                    <option value="on_trip">On Route</option>
                    <option value="in_shop">In Shop</option>
                    <option value="retired">Retired</option>
                  </select>
                  <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} style={{ ...inputStyle, width: "130px", marginTop: 0 }}>
                    <option value="all">All Types</option>
                    <option value="truck">Trucks</option>
                    <option value="van">Vans</option>
                    <option value="bike">Cargo EV / Bike</option>
                  </select>
                </div>

                <div className="flex items-center gap-1 p-1 rounded-lg" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}>
                  {(["cards", "table"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setVehicleViewMode(mode)}
                      className="px-3 py-1 rounded text-xs font-semibold capitalize cursor-pointer"
                      style={{
                        background: vehicleViewMode === mode ? "var(--bg-surface)" : "transparent",
                        color: vehicleViewMode === mode ? "var(--text-primary)" : "var(--text-muted)",
                        border: "none",
                      }}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              {vehicleViewMode === "cards" ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredVehicles.map((v) => (
                    <div
                      key={v.id}
                      onClick={() => setInspectedVehicleId(v.id)}
                      className="ops-card p-5 flex flex-col justify-between cursor-pointer"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="plate-chip">{v.registrationNumber}</span>
                          <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                            <StatusBadge status={v.status} />
                            {currentUser.role === "manager" && (
                              <button
                                type="button"
                                onClick={() => handleDeleteVehicle(v.id)}
                                title="Remove Vehicle"
                                style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              </button>
                            )}
                          </div>
                        </div>

                        <h3 className="text-base font-bold" style={{ color: "var(--text-primary)" }}>
                          {v.name}
                        </h3>
                        <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                          {v.region || "Unassigned Corridor"} · <span className="uppercase font-mono">{v.vehicleType}</span>
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-3 mt-4 pt-4" style={{ borderTop: "1px solid var(--border-subtle)" }}>
                        <div>
                          <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>Max Payload</div>
                          <div className="font-mono text-sm font-semibold mt-0.5 tabular-nums">{formatNumber(v.maxLoadCapacity)} kg</div>
                        </div>
                        <div>
                          <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>Odometer</div>
                          <div className="font-mono text-sm font-semibold mt-0.5 tabular-nums">{formatNumber(v.odometer)} km</div>
                        </div>
                        {isFinancialRole && (
                          <>
                            <div>
                              <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>Op. Cost</div>
                              <div className="font-mono text-sm font-semibold mt-0.5 tabular-nums">{formatCurrency(v.total_operational_cost)}</div>
                            </div>
                            <div>
                              <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>Asset ROI</div>
                              <div
                                className="font-mono text-sm font-bold mt-0.5 tabular-nums"
                                style={{ color: (v.roi || 0) >= 0 ? "var(--status-success)" : "var(--status-danger)" }}
                              >
                                {(v.roi || 0) >= 0 ? "+" : ""}
                                {(v.roi || 0).toFixed(1)}%
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="ops-card overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr style={{ background: "var(--bg-elevated)", borderBottom: "1px solid var(--border-subtle)" }}>
                          {["Plate", "Model", "Type", "Corridor", "Payload", "Odometer", ...(isFinancialRole ? ["Op. Cost", "ROI"] : []), "Status"].map((h) => (
                            <th key={h} className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredVehicles.map((v) => (
                          <tr
                            key={v.id}
                            onClick={() => setInspectedVehicleId(v.id)}
                            className="cursor-pointer transition-colors"
                            style={{ borderBottom: "1px solid var(--border-subtle)" }}
                            onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-elevated)")}
                            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                          >
                            <td className="px-4 py-3.5"><span className="plate-chip">{v.registrationNumber}</span></td>
                            <td className="px-4 py-3.5 text-xs font-bold">{v.name}</td>
                            <td className="px-4 py-3.5 font-mono text-xs uppercase" style={{ color: "var(--text-muted)" }}>{v.vehicleType}</td>
                            <td className="px-4 py-3.5 text-xs" style={{ color: "var(--text-secondary)" }}>{v.region || "—"}</td>
                            <td className="px-4 py-3.5 font-mono text-xs tabular-nums">{formatNumber(v.maxLoadCapacity)} kg</td>
                            <td className="px-4 py-3.5 font-mono text-xs tabular-nums">{formatNumber(v.odometer)} km</td>
                            {isFinancialRole && (
                              <>
                                <td className="px-4 py-3.5 font-mono text-xs tabular-nums">{formatCurrency(v.total_operational_cost)}</td>
                                <td className="px-4 py-3.5 font-mono text-xs font-bold tabular-nums" style={{ color: (v.roi || 0) >= 0 ? "var(--status-success)" : "var(--status-danger)" }}>
                                  {(v.roi || 0).toFixed(1)}%
                                </td>
                              </>
                            )}
                            <td className="px-4 py-3.5"><StatusBadge status={v.status} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ============================================================
              TAB 3: DRIVERS & SAFETY
              ============================================================ */}
          {activeTab === "drivers" && (
            <div className="space-y-5 animate-fade-in">
              <div className="ops-card p-4 flex flex-wrap gap-3 items-center">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search driver name or license number..."
                  style={{ ...inputStyle, flex: 1, minWidth: "220px", marginTop: 0 }}
                />
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ ...inputStyle, width: "190px", marginTop: 0 }}>
                  <option value="all">All Drivers ({drivers.length})</option>
                  <option value="available">Available</option>
                  <option value="on_trip">On Route</option>
                  <option value="off_duty">Off Duty</option>
                  <option value="suspended">Suspended</option>
                  <option value="expiring">Expiring License (&le;15d)</option>
                </select>
              </div>

              <div className="ops-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr style={{ background: "var(--bg-elevated)", borderBottom: "1px solid var(--border-subtle)" }}>
                        {[
                          "Driver",
                          "License ID",
                          "Class",
                          "License Expiry",
                          "Contact",
                          ...(currentUser.role !== "driver" && currentUser.role !== "dispatcher" ? ["Safety Score"] : []),
                          "Status",
                          ...(currentUser.role === "manager" ? [""] : []),
                        ].map((h, i) => (
                          <th key={i} className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredDrivers.map((d) => {
                        const daysLeft = daysUntil(d.licenseExpiryDate);
                        const isExpired = daysLeft < 0;
                        const isExpiringSoon = daysLeft >= 0 && daysLeft <= 15;
                        return (
                          <tr
                            key={d.id}
                            onClick={() => setInspectedDriverId(d.id)}
                            className="cursor-pointer transition-colors"
                            style={{ borderBottom: "1px solid var(--border-subtle)" }}
                            onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-elevated)")}
                            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                          >
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-2.5">
                                <div
                                  className="w-7 h-7 rounded-full flex items-center justify-center font-mono text-[11px] font-bold shrink-0"
                                  style={{ background: "var(--bg-elevated)", color: "var(--text-primary)", border: "1px solid var(--border-default)" }}
                                >
                                  {getInitials(d.name)}
                                </div>
                                <span className="text-xs font-bold" style={{ color: "var(--text-primary)" }}>
                                  {d.name}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 font-mono text-xs" style={{ color: "var(--text-secondary)" }}>
                              {d.licenseNumber}
                            </td>
                            <td className="px-4 py-3.5 text-xs" style={{ color: "var(--text-muted)" }}>
                              {d.licenseCategory || "Standard"}
                            </td>
                            <td className="px-4 py-3.5 text-xs">
                              <div className="flex items-center gap-2">
                                <span className="font-mono" style={{ color: isExpired || isExpiringSoon ? "var(--status-danger)" : "var(--text-secondary)" }}>
                                  {new Date(d.licenseExpiryDate).toLocaleDateString()}
                                </span>
                                {(isExpired || isExpiringSoon) && (
                                  <span
                                    className="font-mono text-[10px] px-1.5 py-0.5 rounded font-semibold"
                                    style={{
                                      background: isExpired ? "rgba(190,18,60,0.1)" : "rgba(180,83,9,0.1)",
                                      color: isExpired ? "var(--status-danger)" : "var(--status-warning)",
                                    }}
                                  >
                                    {isExpired ? "EXPIRED" : `${daysLeft}d left`}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3.5 font-mono text-xs" style={{ color: "var(--text-muted)" }}>
                              {d.contactNumber || "—"}
                            </td>
                            {currentUser.role !== "driver" && currentUser.role !== "dispatcher" && (
                              <td className="px-4 py-3.5">
                                <div className="flex items-center gap-2">
                                  <span
                                    className="font-mono text-xs font-bold tabular-nums w-11"
                                    style={{
                                      color:
                                        d.safetyScore >= 85
                                          ? "var(--status-success)"
                                          : d.safetyScore >= 65
                                          ? "var(--status-warning)"
                                          : "var(--status-danger)",
                                    }}
                                  >
                                    {d.safetyScore}%
                                  </span>
                                  <div className="w-16 h-1.5 rounded-full overflow-hidden" style={{ background: "var(--bg-elevated)" }}>
                                    <div
                                      className="h-full rounded-full"
                                      style={{
                                        width: `${d.safetyScore}%`,
                                        background:
                                          d.safetyScore >= 85
                                            ? "#0f766e"
                                            : d.safetyScore >= 65
                                            ? "#b45309"
                                            : "#be123c",
                                      }}
                                    />
                                  </div>
                                </div>
                              </td>
                            )}
                            <td className="px-4 py-3.5"><StatusBadge status={d.status} /></td>
                            {currentUser.role === "manager" && (
                              <td className="px-4 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteDriver(d.id)}
                                  style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                  </svg>
                                </button>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================
              TAB 4: TRIPS & DISPATCH BOARD
              ============================================================ */}
          {activeTab === "trips" && (
            <div className="space-y-5 animate-fade-in">
              <div className="ops-card p-4 flex flex-wrap gap-3 items-center justify-between">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: "all", label: "All", count: trips.length },
                    { id: "draft", label: "Draft", count: trips.filter((t) => t.state === "draft").length },
                    { id: "dispatched", label: "Dispatched", count: trips.filter((t) => t.state === "dispatched").length },
                    { id: "completed", label: "Completed", count: trips.filter((t) => t.state === "completed").length },
                    { id: "cancelled", label: "Cancelled", count: trips.filter((t) => t.state === "cancelled").length },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatusFilter(tab.id)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer flex items-center gap-1.5"
                      style={{
                        background: statusFilter === tab.id ? "var(--bg-elevated)" : "transparent",
                        color: statusFilter === tab.id ? "var(--text-primary)" : "var(--text-muted)",
                        border: statusFilter === tab.id ? "1px solid var(--border-default)" : "1px solid transparent",
                      }}
                    >
                      {tab.label}
                      <span className="font-mono text-[10px]" style={{ color: "var(--text-muted)" }}>
                        {tab.count}
                      </span>
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search trip ID, route, vehicle, or driver..."
                  style={{ ...inputStyle, width: "280px", maxWidth: "100%", marginTop: 0 }}
                />
              </div>

              <div className="ops-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr style={{ background: "var(--bg-elevated)", borderBottom: "1px solid var(--border-subtle)" }}>
                        {["Trip ID", "Origin → Destination", "Vehicle", "Driver", "Cargo", "Distance", "Economy", "Status", "Actions"].map((h) => (
                          <th key={h} className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTrips.map((trip) => {
                        const economy =
                          trip.state === "completed" && trip.actualDistance && trip.fuelConsumed
                            ? (trip.actualDistance / trip.fuelConsumed).toFixed(2)
                            : null;
                        return (
                          <tr
                            key={trip.id}
                            onClick={() => setInspectedTripId(trip.id)}
                            className="cursor-pointer transition-colors"
                            style={{ borderBottom: "1px solid var(--border-subtle)" }}
                            onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-elevated)")}
                            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                          >
                            <td className="px-4 py-3.5 font-mono text-xs font-bold whitespace-nowrap">{trip.name}</td>
                            <td className="px-4 py-3.5 text-xs">
                              <div className="font-medium" style={{ color: "var(--text-primary)" }}>{trip.source}</div>
                              <div style={{ color: "var(--text-muted)" }}>→ {trip.destination}</div>
                            </td>
                            <td className="px-4 py-3.5 text-xs">
                              <div className="font-medium" style={{ color: "var(--text-secondary)" }}>{trip.vehicle?.name || "—"}</div>
                              {trip.vehicle?.registrationNumber && (
                                <div className="font-mono text-[10px]" style={{ color: "var(--text-muted)" }}>{trip.vehicle.registrationNumber}</div>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-xs" style={{ color: "var(--text-secondary)" }}>{trip.driver?.name || "—"}</td>
                            <td className="px-4 py-3.5 font-mono text-xs tabular-nums">{formatNumber(trip.cargoWeight)} kg</td>
                            <td className="px-4 py-3.5 font-mono text-xs tabular-nums">
                              {trip.actualDistance ? `${trip.actualDistance} km` : `${trip.plannedDistance} km`}
                            </td>
                            <td className="px-4 py-3.5 font-mono text-xs tabular-nums" style={{ color: economy ? "var(--status-success)" : "var(--text-muted)" }}>
                              {economy ? `${economy} km/L` : "—"}
                            </td>
                            <td className="px-4 py-3.5"><StatusBadge status={trip.state} /></td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                                {trip.state === "draft" && currentUser.role !== "safety" && currentUser.role !== "analyst" && (
                                  <button
                                    type="button"
                                    onClick={() => handleDispatchTrip(trip.id)}
                                    className="px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer"
                                    style={{ background: "var(--accent-soft)", color: "var(--accent)", border: "1px solid var(--accent-border)" }}
                                  >
                                    Dispatch
                                  </button>
                                )}
                                {trip.state === "dispatched" && currentUser.role !== "safety" && currentUser.role !== "analyst" && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedTrip(trip);
                                      setCompletionForm({ actualDistance: String(trip.plannedDistance || ""), fuelConsumed: "" });
                                      setShowCompleteModal(true);
                                    }}
                                    className="px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer"
                                    style={{ background: "rgba(15, 118, 110, 0.1)", color: "var(--status-success)", border: "1px solid rgba(15, 118, 110, 0.25)" }}
                                  >
                                    Complete
                                  </button>
                                )}
                                {(trip.state === "draft" || trip.state === "dispatched") && currentUser.role !== "safety" && currentUser.role !== "analyst" && (
                                  <button
                                    type="button"
                                    onClick={() => handleCancelTrip(trip.id)}
                                    className="px-2 py-1 rounded text-[11px] font-medium cursor-pointer"
                                    style={{ background: "var(--bg-elevated)", color: "var(--text-muted)", border: "1px solid var(--border-default)" }}
                                  >
                                    Cancel
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================
              TAB 5: MAINTENANCE SHOP
              ============================================================ */}
          {activeTab === "maintenance" && (
            <div className="space-y-5 animate-fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="ops-card p-5">
                  <div className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>Active Work Orders</div>
                  <div className="text-2xl font-extrabold mt-2 tabular-nums" style={{ color: "var(--status-warning)" }}>
                    {openMaintOrders.length}
                  </div>
                </div>
                <div className="ops-card p-5">
                  <div className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>Open Repair Commitments</div>
                  <div className="text-2xl font-extrabold mt-2 tabular-nums font-mono" style={{ color: "var(--text-primary)" }}>
                    {formatCurrency(openMaintCost)}
                  </div>
                </div>
                <div className="ops-card p-5">
                  <div className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>Total Historical Service Spend</div>
                  <div className="text-2xl font-extrabold mt-2 tabular-nums font-mono" style={{ color: "var(--text-primary)" }}>
                    {formatCurrency(maintenanceLogs.reduce((s, m) => s + (m.cost || 0), 0))}
                  </div>
                </div>
              </div>

              <div className="ops-card p-4 flex flex-wrap gap-3 items-center">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search service type, vehicle, or registration plate..."
                  style={{ ...inputStyle, flex: 1, minWidth: "220px", marginTop: 0 }}
                />
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ ...inputStyle, width: "160px", marginTop: 0 }}>
                  <option value="all">All Orders</option>
                  <option value="active">Open Orders</option>
                  <option value="closed">Closed History</option>
                </select>
              </div>

              <div className="ops-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr style={{ background: "var(--bg-elevated)", borderBottom: "1px solid var(--border-subtle)" }}>
                        {["Date", "Vehicle", "Work Order & Scope", "Cost", "Status", ...(isFinancialRole ? ["Action"] : [])].map((h) => (
                          <th key={h} className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredMaintenance.map((m) => (
                        <tr key={m.id} style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                          <td className="px-4 py-3.5 font-mono text-xs whitespace-nowrap" style={{ color: "var(--text-secondary)" }}>
                            {new Date(m.date).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3.5 text-xs">
                            <div className="font-bold">{m.vehicle?.name || "—"}</div>
                            {m.vehicle?.registrationNumber && (
                              <span className="plate-chip mt-1">{m.vehicle.registrationNumber}</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-xs max-w-md">
                            <div className="font-semibold" style={{ color: "var(--text-primary)" }}>{m.maintenanceType}</div>
                            {m.notes && <div className="mt-0.5" style={{ color: "var(--text-muted)" }}>{m.notes}</div>}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-xs font-bold tabular-nums">
                            {formatCurrency(m.cost)}
                          </td>
                          <td className="px-4 py-3.5"><StatusBadge status={m.status} /></td>
                          {isFinancialRole && (
                            <td className="px-4 py-3.5">
                              {m.status === "active" ? (
                                <button
                                  type="button"
                                  onClick={() => handleCloseMaintenance(m.id)}
                                  className="px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer"
                                  style={{ background: "rgba(15, 118, 110, 0.1)", color: "var(--status-success)", border: "1px solid rgba(15, 118, 110, 0.25)" }}
                                >
                                  Close & Release
                                </button>
                              ) : (
                                <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>Completed</span>
                              )}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================
              TAB 6: FINANCE & COST LEDGER
              ============================================================ */}
          {activeTab === "finance" && (
            <div className="space-y-6 animate-fade-in">
              {/* Sub-navigation + Vehicle Filter */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3" style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                <div className="flex gap-2">
                  {[
                    { id: "fuel", label: "Fuel Logs", count: fuelLogs.length },
                    { id: "expenses", label: "Tolls & Expenses", count: expenses.length },
                    { id: "analytics", label: "Unit Economics" },
                  ].map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setFinanceSubTab(sub.id)}
                      className="px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 cursor-pointer"
                      style={{
                        background: financeSubTab === sub.id ? "var(--bg-surface)" : "transparent",
                        color: financeSubTab === sub.id ? "var(--text-primary)" : "var(--text-muted)",
                        border: financeSubTab === sub.id ? "1px solid var(--border-default)" : "1px solid transparent",
                      }}
                    >
                      {sub.label}
                      {sub.count !== undefined && (
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded" style={{ background: "var(--bg-elevated)", color: "var(--text-secondary)" }}>
                          {sub.count}
                        </span>
                      )}
                    </button>
                  ))}
                </div>

                {financeSubTab !== "analytics" && (
                  <div className="flex items-center gap-2">
                    <select
                      value={financeVehicleFilter}
                      onChange={(e) => setFinanceVehicleFilter(e.target.value)}
                      style={{ ...inputStyle, width: "210px", marginTop: 0 }}
                    >
                      <option value="all">All Vehicles</option>
                      {vehicles.map((v) => (
                        <option key={v.id} value={String(v.id)}>
                          {v.name} ({v.registrationNumber})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        handleExportCSV(
                          financeSubTab === "fuel" ? filteredFuelLogs : filteredExpenses,
                          financeSubTab === "fuel" ? "transitops_fuel.csv" : "transitops_expenses.csv"
                        )
                      }
                      className="px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                      style={{
                        background: "var(--bg-surface)",
                        color: "var(--text-secondary)",
                        border: "1px solid var(--border-default)",
                      }}
                    >
                      Export CSV
                    </button>
                  </div>
                )}
              </div>

              {financeSubTab === "fuel" && (
                <div className="ops-card overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr style={{ background: "var(--bg-elevated)", borderBottom: "1px solid var(--border-subtle)" }}>
                          {["Date", "Vehicle", "Volume", "Total Cost", "Rate / L", "Trip Reference"].map((h) => (
                            <th key={h} className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredFuelLogs.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="px-4 py-10 text-center text-sm" style={{ color: "var(--text-muted)" }}>
                              No fuel records match this filter.
                            </td>
                          </tr>
                        ) : (
                          filteredFuelLogs.map((log) => (
                            <tr key={log.id} style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                              <td className="px-4 py-3.5 font-mono text-xs" style={{ color: "var(--text-secondary)" }}>
                                {new Date(log.date).toLocaleDateString()}
                              </td>
                              <td className="px-4 py-3.5 text-xs">
                                <span className="font-bold">{log.vehicle?.name || "—"}</span>
                                {log.vehicle?.registrationNumber && (
                                  <span className="ml-2 plate-chip">{log.vehicle.registrationNumber}</span>
                                )}
                              </td>
                              <td className="px-4 py-3.5 font-mono text-xs tabular-nums">{log.liters.toFixed(1)} L</td>
                              <td className="px-4 py-3.5 font-mono text-xs font-bold tabular-nums">{formatCurrency(log.cost)}</td>
                              <td className="px-4 py-3.5 font-mono text-xs tabular-nums" style={{ color: "var(--text-muted)" }}>
                                {formatCurrency(log.cost / (log.liters || 1))}
                              </td>
                              <td className="px-4 py-3.5 text-xs">
                                {log.trip ? (
                                  <span className="plate-chip">{log.trip.name}</span>
                                ) : (
                                  <span style={{ color: "var(--text-muted)" }}>Depot Refill</span>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {financeSubTab === "expenses" && (
                <div className="ops-card overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr style={{ background: "var(--bg-elevated)", borderBottom: "1px solid var(--border-subtle)" }}>
                          {["Date", "Vehicle", "Category", "Amount"].map((h) => (
                            <th key={h} className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredExpenses.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="px-4 py-10 text-center text-sm" style={{ color: "var(--text-muted)" }}>
                              No expense entries match this filter.
                            </td>
                          </tr>
                        ) : (
                          filteredExpenses.map((exp) => (
                            <tr key={exp.id} style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                              <td className="px-4 py-3.5 font-mono text-xs" style={{ color: "var(--text-secondary)" }}>
                                {new Date(exp.date).toLocaleDateString()}
                              </td>
                              <td className="px-4 py-3.5 text-xs">
                                <span className="font-bold">{exp.vehicle?.name || "—"}</span>
                                {exp.vehicle?.registrationNumber && (
                                  <span className="ml-2 plate-chip">{exp.vehicle.registrationNumber}</span>
                                )}
                              </td>
                              <td className="px-4 py-3.5">
                                <span className="font-mono text-[11px] uppercase px-2 py-0.5 rounded" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)", color: "var(--text-secondary)" }}>
                                  {exp.expenseType}
                                </span>
                              </td>
                              <td className="px-4 py-3.5 font-mono text-xs font-bold tabular-nums">{formatCurrency(exp.amount)}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {financeSubTab === "analytics" && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    {[
                      {
                        label: "Total Fuel Spend",
                        val: formatCurrency(fuelLogs.reduce((s, l) => s + l.cost, 0)),
                        sub: `${fuelLogs.reduce((s, l) => s + l.liters, 0).toFixed(1)} L consumed`,
                      },
                      {
                        label: "Tolls, Insurance & Other",
                        val: formatCurrency(expenses.reduce((s, e) => s + e.amount, 0)),
                        sub: `${expenses.length} recorded receipts`,
                      },
                      {
                        label: "Avg Fleet Economy",
                        val: avgFleetEfficiency ? `${avgFleetEfficiency.toFixed(2)} km/L` : "N/A",
                        sub: "Across completed corridors",
                      },
                      {
                        label: "Portfolio Vehicle ROI",
                        val: `${(
                          vehicles.reduce((s, v) => s + (v.roi || 0), 0) /
                          (vehicles.length || 1)
                        ).toFixed(1)}%`,
                        sub: "Net revenue vs acquisition",
                      },
                    ].map((card) => (
                      <div key={card.label} className="ops-card p-5">
                        <div className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>{card.label}</div>
                        <div className="text-2xl font-extrabold mt-2 font-mono tabular-nums" style={{ color: "var(--text-primary)" }}>{card.val}</div>
                        <div className="text-xs mt-1.5" style={{ color: "var(--text-muted)" }}>{card.sub}</div>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <div className="ops-card p-6">
                      <div className="flex items-center justify-between mb-5">
                        <h3 className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
                          Expense Breakdown by Unit
                        </h3>
                        <div className="flex items-center gap-3 text-[11px]" style={{ color: "var(--text-muted)" }}>
                          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm" style={{ background: "#1d4ed8" }} />Fuel</span>
                          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm" style={{ background: "#b45309" }} />Maint.</span>
                          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm" style={{ background: "#64748b" }} />Other</span>
                        </div>
                      </div>
                      <div className="space-y-4">
                        {[...vehicles]
                          .sort((a, b) => (b.total_operational_cost || 0) - (a.total_operational_cost || 0))
                          .slice(0, 6)
                          .map((v) => {
                            const fuel = v.total_fuel_cost || 0;
                            const maint = v.total_maintenance_cost || 0;
                            const other = v.total_other_cost || 0;
                            const total = v.total_operational_cost || 0;
                            const safeTotal = total || 1;
                            return (
                              <div key={v.id} className="space-y-1.5">
                                <div className="flex justify-between text-xs">
                                  <span className="font-semibold">{v.name}</span>
                                  <span className="font-mono font-bold tabular-nums">{formatCurrency(total)}</span>
                                </div>
                                <div className="w-full h-2.5 rounded overflow-hidden flex" style={{ background: "var(--bg-elevated)" }}>
                                  <div style={{ width: `${(fuel / safeTotal) * 100}%`, background: "#1d4ed8" }} />
                                  <div style={{ width: `${(maint / safeTotal) * 100}%`, background: "#b45309" }} />
                                  <div style={{ width: `${(other / safeTotal) * 100}%`, background: "#64748b" }} />
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </div>

                    <div className="ops-card p-6">
                      <h3 className="text-sm font-bold mb-5" style={{ color: "var(--text-primary)" }}>
                        Measured Fuel Efficiency (km/L)
                      </h3>
                      <div className="space-y-4">
                        {vehicles
                          .filter((v) =>
                            trips.some(
                              (t) =>
                                t.vehicle?.id === v.id &&
                                t.state === "completed" &&
                                t.actualDistance &&
                                t.fuelConsumed
                            )
                          )
                          .slice(0, 6)
                          .map((v) => {
                            const vehTrips = trips.filter(
                              (t) =>
                                t.vehicle?.id === v.id &&
                                t.state === "completed" &&
                                t.actualDistance &&
                                t.fuelConsumed
                            );
                            const dist = vehTrips.reduce((s, t) => s + t.actualDistance, 0);
                            const fuel = vehTrips.reduce((s, t) => s + t.fuelConsumed, 0);
                            const eff = fuel > 0 ? dist / fuel : 0;
                            const pct = Math.min(100, (eff / 15) * 100);
                            return (
                              <div key={v.id} className="space-y-1.5">
                                <div className="flex justify-between text-xs">
                                  <span className="font-semibold">{v.name}</span>
                                  <span className="font-mono font-bold tabular-nums" style={{ color: "var(--status-success)" }}>
                                    {eff.toFixed(2)} km/L
                                  </span>
                                </div>
                                <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: "var(--bg-elevated)" }}>
                                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: "#0f766e" }} />
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  </div>

                  {/* Regional Corridor P&L Breakdown */}
                  <div className="ops-card p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
                          Corridor Profitability &amp; Spend Summary
                        </h3>
                        <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                          Aggregated revenue, fuel, maintenance, and margin per operating corridor
                        </p>
                      </div>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr style={{ background: "var(--bg-elevated)", borderBottom: "1px solid var(--border-subtle)" }}>
                            {["Corridor", "Units", "Revenue", "Fuel", "Maintenance", "Tolls/Other", "Net Margin"].map((h) => (
                              <th key={h} className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {Array.from(new Set(vehicles.map((v) => v.region || "Global"))).map((region) => {
                            const rVeh = vehicles.filter((v) => (v.region || "Global") === region);
                            const rev = rVeh.reduce((s, v) => s + (v.revenue || 0), 0);
                            const fuel = rVeh.reduce((s, v) => s + (v.total_fuel_cost || 0), 0);
                            const maint = rVeh.reduce((s, v) => s + (v.total_maintenance_cost || 0), 0);
                            const other = rVeh.reduce((s, v) => s + (v.total_other_cost || 0), 0);
                            const net = rev - (fuel + maint + other);
                            return (
                              <tr key={region} style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                                <td className="px-4 py-3 text-xs font-bold">{region}</td>
                                <td className="px-4 py-3 font-mono text-xs">{rVeh.length}</td>
                                <td className="px-4 py-3 font-mono text-xs tabular-nums">{formatCurrency(rev)}</td>
                                <td className="px-4 py-3 font-mono text-xs tabular-nums" style={{ color: "var(--text-secondary)" }}>{formatCurrency(fuel)}</td>
                                <td className="px-4 py-3 font-mono text-xs tabular-nums" style={{ color: "var(--text-secondary)" }}>{formatCurrency(maint)}</td>
                                <td className="px-4 py-3 font-mono text-xs tabular-nums" style={{ color: "var(--text-secondary)" }}>{formatCurrency(other)}</td>
                                <td className="px-4 py-3 font-mono text-xs font-bold tabular-nums" style={{ color: net >= 0 ? "var(--status-success)" : "var(--status-danger)" }}>
                                  {formatCurrency(net)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* ============================================================
          MODALS
          ============================================================ */}
      {[
        {
          show: showVehicleModal,
          title: "Register Fleet Vehicle",
          onClose: () => setShowVehicleModal(false),
          onSubmit: handleCreateVehicle,
          submitLabel: "Save Vehicle",
          body: (
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label style={labelStyle}>Vehicle Name / Model</label>
                <input type="text" required value={vehicleForm.name} onChange={(e) => setVehicleForm({ ...vehicleForm, name: e.target.value })} placeholder="e.g. Tata Prima 5530.S" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Registration Number</label>
                <input type="text" required value={vehicleForm.registrationNumber} onChange={(e) => setVehicleForm({ ...vehicleForm, registrationNumber: e.target.value })} placeholder="e.g. MH-12-TR-9999" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Vehicle Type</label>
                <select value={vehicleForm.vehicleType} onChange={(e) => setVehicleForm({ ...vehicleForm, vehicleType: e.target.value })} style={inputStyle}>
                  <option value="van">Van</option>
                  <option value="truck">Truck</option>
                  <option value="bike">Cargo EV / Bike</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Max Payload (kg)</label>
                <input type="number" required value={vehicleForm.maxLoadCapacity} onChange={(e) => setVehicleForm({ ...vehicleForm, maxLoadCapacity: e.target.value })} placeholder="3500" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Odometer (km)</label>
                <input type="number" value={vehicleForm.odometer} onChange={(e) => setVehicleForm({ ...vehicleForm, odometer: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Acquisition Cost ($)</label>
                <input type="number" value={vehicleForm.acquisitionCost} onChange={(e) => setVehicleForm({ ...vehicleForm, acquisitionCost: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Corridor / Region</label>
                <input type="text" value={vehicleForm.region} onChange={(e) => setVehicleForm({ ...vehicleForm, region: e.target.value })} placeholder="West Corridor" style={inputStyle} />
              </div>
            </div>
          ),
        },
        {
          show: showDriverModal,
          title: "Register Driver Profile",
          onClose: () => setShowDriverModal(false),
          onSubmit: handleCreateDriver,
          submitLabel: "Add Driver",
          body: (
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label style={labelStyle}>Full Name</label>
                <input type="text" required value={driverForm.name} onChange={(e) => setDriverForm({ ...driverForm, name: e.target.value })} placeholder="e.g. Rohan Deshmukh" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>License Number</label>
                <input type="text" required value={driverForm.licenseNumber} onChange={(e) => setDriverForm({ ...driverForm, licenseNumber: e.target.value })} placeholder="MH-1420200118" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>License Class</label>
                <input type="text" value={driverForm.licenseCategory} onChange={(e) => setDriverForm({ ...driverForm, licenseCategory: e.target.value })} placeholder="Heavy Commercial (HCV)" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>License Expiry Date</label>
                <input type="date" required value={driverForm.licenseExpiryDate} onChange={(e) => setDriverForm({ ...driverForm, licenseExpiryDate: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Contact Number</label>
                <input type="text" value={driverForm.contactNumber} onChange={(e) => setDriverForm({ ...driverForm, contactNumber: e.target.value })} placeholder="+91 98765 43210" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Safety Score (0–100)</label>
                <input type="number" value={driverForm.safetyScore} onChange={(e) => setDriverForm({ ...driverForm, safetyScore: e.target.value })} style={inputStyle} />
              </div>
            </div>
          ),
        },
        {
          show: showTripModal,
          title: "Schedule Trip Order",
          onClose: () => setShowTripModal(false),
          onSubmit: handleCreateTrip,
          submitLabel: "Create Trip Draft",
          body: (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label style={labelStyle}>Origin Hub</label>
                <input type="text" required value={tripForm.source} onChange={(e) => setTripForm({ ...tripForm, source: e.target.value })} placeholder="e.g. Mumbai JNPT" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Destination Hub</label>
                <input type="text" required value={tripForm.destination} onChange={(e) => setTripForm({ ...tripForm, destination: e.target.value })} placeholder="e.g. Pune Chakan" style={inputStyle} />
              </div>
              <div className="col-span-2">
                <label style={labelStyle}>Available Vehicle</label>
                <select required value={tripForm.vehicleId} onChange={(e) => setTripForm({ ...tripForm, vehicleId: e.target.value })} style={inputStyle}>
                  <option value="">-- Choose Vehicle --</option>
                  {vehicles.filter((v) => v.status === "available").map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.registrationNumber}) — Max {formatNumber(v.maxLoadCapacity)} kg
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-2">
                <label style={labelStyle}>Compliant Driver</label>
                <select required value={tripForm.driverId} onChange={(e) => setTripForm({ ...tripForm, driverId: e.target.value })} style={inputStyle}>
                  <option value="">-- Choose Driver --</option>
                  {drivers.filter((d) => d.status === "available" && new Date(d.licenseExpiryDate) > new Date()).map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.licenseCategory || "Standard"})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Cargo Weight (kg)</label>
                <input type="number" required value={tripForm.cargoWeight} onChange={(e) => setTripForm({ ...tripForm, cargoWeight: e.target.value })} placeholder="1500" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Planned Distance (km)</label>
                <input type="number" required value={tripForm.plannedDistance} onChange={(e) => setTripForm({ ...tripForm, plannedDistance: e.target.value })} placeholder="150" style={inputStyle} />
              </div>
              {(() => {
                const selVeh = vehicles.find((v) => String(v.id) === tripForm.vehicleId);
                const w = parseFloat(tripForm.cargoWeight || "0");
                if (!selVeh || !w) return null;
                const pct = (w / selVeh.maxLoadCapacity) * 100;
                const over = w > selVeh.maxLoadCapacity;
                return (
                  <div
                    className="col-span-2 p-3 rounded-lg space-y-1.5"
                    style={{
                      background: over ? "rgba(190, 18, 60, 0.08)" : "var(--bg-elevated)",
                      border: `1px solid ${over ? "rgba(190, 18, 60, 0.3)" : "var(--border-subtle)"}`,
                    }}
                  >
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold" style={{ color: over ? "var(--status-danger)" : "var(--text-secondary)" }}>
                        {over
                          ? `Exceeds max axle limit by ${formatNumber(w - selVeh.maxLoadCapacity)} kg`
                          : "Axle Payload Validation"}
                      </span>
                      <span className="font-mono font-bold">
                        {formatNumber(w)} / {formatNumber(selVeh.maxLoadCapacity)} kg ({pct.toFixed(0)}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: "var(--bg-surface)" }}>
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(100, pct)}%`,
                          background: over ? "var(--status-danger)" : pct > 85 ? "var(--status-warning)" : "var(--status-success)",
                        }}
                      />
                    </div>
                  </div>
                );
              })()}
            </div>
          ),
        },
        {
          show: showCompleteModal,
          title: `Complete Trip ${selectedTrip?.name || ""}`,
          onClose: () => {
            setShowCompleteModal(false);
            setSelectedTrip(null);
          },
          onSubmit: handleCompleteTrip,
          submitLabel: "Complete & Log Fuel",
          body: (
            <div className="space-y-4">
              {selectedTrip && (
                <div className="p-3 rounded-lg text-xs" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}>
                  <div className="font-semibold">{selectedTrip.source} → {selectedTrip.destination}</div>
                  <div className="mt-0.5" style={{ color: "var(--text-muted)" }}>
                    {selectedTrip.vehicle?.name} · Driver: {selectedTrip.driver?.name}
                  </div>
                </div>
              )}
              <div>
                <label style={labelStyle}>Actual Distance Driven (km)</label>
                <input type="number" required step="0.1" value={completionForm.actualDistance} onChange={(e) => setCompletionForm({ ...completionForm, actualDistance: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Fuel Consumed (Liters)</label>
                <input type="number" required step="0.1" value={completionForm.fuelConsumed} onChange={(e) => setCompletionForm({ ...completionForm, fuelConsumed: e.target.value })} placeholder="e.g. 42.5" style={inputStyle} />
              </div>
            </div>
          ),
        },
        {
          show: showMaintenanceModal,
          title: "Log Maintenance Work Order",
          onClose: () => setShowMaintenanceModal(false),
          onSubmit: handleCreateMaintenance,
          submitLabel: "Create Work Order",
          body: (
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label style={labelStyle}>Vehicle</label>
                <select required value={maintenanceForm.vehicleId} onChange={(e) => setMaintenanceForm({ ...maintenanceForm, vehicleId: e.target.value })} style={inputStyle}>
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>{v.name} ({v.registrationNumber})</option>
                  ))}
                </select>
              </div>
              <div className="col-span-2">
                <label style={labelStyle}>Service / Repair Scope</label>
                <input type="text" required value={maintenanceForm.maintenanceType} onChange={(e) => setMaintenanceForm({ ...maintenanceForm, maintenanceType: e.target.value })} placeholder="e.g. Brake Chamber Replacement" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Estimated Cost ($)</label>
                <input type="number" required step="0.01" value={maintenanceForm.cost} onChange={(e) => setMaintenanceForm({ ...maintenanceForm, cost: e.target.value })} placeholder="450.00" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Service Date</label>
                <input type="date" required value={maintenanceForm.date} onChange={(e) => setMaintenanceForm({ ...maintenanceForm, date: e.target.value })} style={inputStyle} />
              </div>
              <div className="col-span-2">
                <label style={labelStyle}>Technician Notes</label>
                <input type="text" value={maintenanceForm.notes} onChange={(e) => setMaintenanceForm({ ...maintenanceForm, notes: e.target.value })} placeholder="Inspection details..." style={inputStyle} />
              </div>
            </div>
          ),
        },
        {
          show: showFuelModal,
          title: "Log Fuel Receipt",
          onClose: () => setShowFuelModal(false),
          onSubmit: handleCreateFuelLog,
          submitLabel: "Save Fuel Log",
          body: (
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label style={labelStyle}>Vehicle</label>
                <select required value={fuelForm.vehicleId} onChange={(e) => setFuelForm({ ...fuelForm, vehicleId: e.target.value })} style={inputStyle}>
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>{v.name} ({v.registrationNumber})</option>
                  ))}
                </select>
              </div>
              <div className="col-span-2">
                <label style={labelStyle}>Linked Trip (Optional)</label>
                <select value={fuelForm.tripId} onChange={(e) => setFuelForm({ ...fuelForm, tripId: e.target.value })} style={inputStyle}>
                  <option value="">Depot Refill (Unlinked)</option>
                  {trips
                    .filter((t) => t.vehicle?.id === parseInt(fuelForm.vehicleId) && t.state === "completed")
                    .map((t) => (
                      <option key={t.id} value={t.id}>{t.name} ({t.source} → {t.destination})</option>
                    ))}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Volume (Liters)</label>
                <input type="number" required step="0.01" value={fuelForm.liters} onChange={(e) => setFuelForm({ ...fuelForm, liters: e.target.value })} placeholder="45.5" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Total Cost ($)</label>
                <input type="number" required step="0.01" value={fuelForm.cost} onChange={(e) => setFuelForm({ ...fuelForm, cost: e.target.value })} placeholder="72.80" style={inputStyle} />
              </div>
              <div className="col-span-2">
                <label style={labelStyle}>Receipt Date</label>
                <input type="date" required value={fuelForm.date} onChange={(e) => setFuelForm({ ...fuelForm, date: e.target.value })} style={inputStyle} />
              </div>
            </div>
          ),
        },
        {
          show: showExpenseModal,
          title: "Log Operational Expense",
          onClose: () => setShowExpenseModal(false),
          onSubmit: handleCreateExpense,
          submitLabel: "Save Expense",
          body: (
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label style={labelStyle}>Vehicle</label>
                <select required value={expenseForm.vehicleId} onChange={(e) => setExpenseForm({ ...expenseForm, vehicleId: e.target.value })} style={inputStyle}>
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>{v.name} ({v.registrationNumber})</option>
                  ))}
                </select>
              </div>
              <div className="col-span-2">
                <label style={labelStyle}>Expense Category</label>
                <select required value={expenseForm.expenseType} onChange={(e) => setExpenseForm({ ...expenseForm, expenseType: e.target.value })} style={inputStyle}>
                  <option value="toll">Highway Toll</option>
                  <option value="parking">Yard / Parking</option>
                  <option value="insurance">Transit Insurance</option>
                  <option value="maintenance">Minor Repair</option>
                  <option value="other">Permit / Other</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Amount ($)</label>
                <input type="number" required step="0.01" value={expenseForm.amount} onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })} placeholder="35.00" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Date</label>
                <input type="date" required value={expenseForm.date} onChange={(e) => setExpenseForm({ ...expenseForm, date: e.target.value })} style={inputStyle} />
              </div>
            </div>
          ),
        },
      ].map((modal) =>
        modal.show ? (
          <div
            key={modal.title}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: "var(--overlay-bg)" }}
          >
            <div
              className="w-full max-w-lg rounded-xl overflow-hidden animate-scale-up"
              style={{
                background: "var(--bg-surface)",
                border: "1px solid var(--border-default)",
                boxShadow: "var(--modal-shadow)",
              }}
            >
              <div
                className="flex justify-between items-center px-6 py-4"
                style={{ borderBottom: "1px solid var(--border-subtle)" }}
              >
                <h3 className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
                  {modal.title}
                </h3>
                <button
                  type="button"
                  onClick={modal.onClose}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <form onSubmit={modal.onSubmit} className="p-6 space-y-4">
                {modal.body}
                <div className="flex justify-end gap-2.5 pt-4" style={{ borderTop: "1px solid var(--border-subtle)" }}>
                  <button
                    type="button"
                    onClick={modal.onClose}
                    className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                    style={{
                      background: "var(--bg-elevated)",
                      color: "var(--text-secondary)",
                      border: "1px solid var(--border-default)",
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                    style={{
                      background: "var(--accent)",
                      color: "#ffffff",
                      border: "none",
                    }}
                  >
                    {modal.submitLabel}
                  </button>
                </div>
              </form>
            </div>
          </div>
        ) : null
      )}

      {/* Global Command Palette (⌘K / Ctrl+K) */}
      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        vehicles={vehicles}
        drivers={drivers}
        trips={trips}
        allowedTabs={[
          { id: "dashboard", label: "Overview" },
          { id: "trips", label: "Trips & Dispatch" },
          { id: "vehicles", label: "Fleet Registry" },
          { id: "drivers", label: "Drivers & Safety" },
          { id: "maintenance", label: "Maintenance Shop" },
          { id: "finance", label: "Finance & Ledger" },
        ].filter((t) => isTabAllowed(t.id))}
        onNavigateTab={handleTabChange}
        onSelectVehicle={(v) => setInspectedVehicleId(v.id)}
        onSelectTrip={(t) => setInspectedTripId(t.id)}
        onSelectDriver={(d) => setInspectedDriverId(d.id)}
      />

      {/* Inspection Slide-Over Drawers */}
      <VehicleDrawer
        vehicle={vehicles.find((v) => v.id === inspectedVehicleId) || null}
        onClose={() => setInspectedVehicleId(null)}
        trips={trips}
        maintenanceLogs={maintenanceLogs}
        fuelLogs={fuelLogs}
        expenses={expenses}
        isFinancialRole={isFinancialRole}
        canChangeStatus={currentUser.role === "manager"}
        onUpdateStatus={handleUpdateVehicleStatus}
      />

      <TripDrawer
        trip={trips.find((t) => t.id === inspectedTripId) || null}
        onClose={() => setInspectedTripId(null)}
        canOperate={currentUser.role !== "safety" && currentUser.role !== "analyst"}
        onDispatch={handleDispatchTrip}
        onComplete={(trip) => {
          setSelectedTrip(trip);
          setCompletionForm({ actualDistance: String(trip.plannedDistance || ""), fuelConsumed: "" });
          setShowCompleteModal(true);
        }}
        onCancel={handleCancelTrip}
      />

      <DriverDrawer
        driver={drivers.find((d) => d.id === inspectedDriverId) || null}
        onClose={() => setInspectedDriverId(null)}
        trips={trips}
        canManage={currentUser.role === "manager" || currentUser.role === "safety"}
        onRenewLicense={handleRenewDriverLicense}
        onUpdateStatus={handleUpdateDriverStatus}
      />
    </div>
  );
}
