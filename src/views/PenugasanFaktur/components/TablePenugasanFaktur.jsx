import React, { useEffect, useMemo, useState } from "react";
import {
  FaBuilding,
  FaCalendarAlt,
  FaCheckCircle,
  FaCheckDouble,
  FaClipboardList,
  FaExchangeAlt,
  FaFileInvoiceDollar,
  FaFilter,
  FaMapMarkerAlt,
  FaUser,
  FaRoute,
  FaSearch,
  FaSyncAlt,
  FaTimes,
  FaClock,
  FaExclamationCircle,
  FaCheck,
  FaEye,
  FaPrint,
} from "react-icons/fa";
import ReactPaginate from "react-paginate";
import Select, { components as selectComponents } from "react-select";
import { swal } from "global/helper/swal";
import storeSchema from "global/store";

const FilterOption = (props) => (
  <selectComponents.Option {...props}>
    <input
      type="checkbox"
      checked={props.isSelected}
      readOnly
      className="checkbox checkbox-primary checkbox-xs mr-2"
    />
    {props.label}
  </selectComponents.Option>
);
const FilterMultiValue = () => null;
const FilterValueContainer = ({ children, ...props }) => {
  const selectedCount = props.getValue().length;
  return (
    <selectComponents.ValueContainer {...props}>
      {selectedCount > 0 ? `${selectedCount} dipilih` : children[0]}
      {children[1]}
    </selectComponents.ValueContainer>
  );
};
const filterSelectComponents = {
  Option: FilterOption,
  MultiValue: FilterMultiValue,
  ValueContainer: FilterValueContainer,
};
const filterSelectStyles = {
  control: (base, state) => ({
    ...base,
    minHeight: 36,
    borderRadius: 9999,
    borderColor: state.isFocused ? "#2563eb" : "#d1d5db",
    boxShadow: "none",
    fontSize: ".875rem",
    ":hover": { borderColor: "#2563eb" },
  }),
  valueContainer: (base) => ({ ...base, padding: "0 10px" }),
  indicatorsContainer: (base) => ({ ...base, height: 36 }),
  menu: (base) => ({ ...base, zIndex: 50 }),
};
const getSelectedFilterOptions = (options, selectedValues) =>
  options.filter((option) => selectedValues.includes(option.value));
const formatDate = (value) => {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getDueDateRowClass = (value) => {
  if (!value) return "";

  // Parse tanggal sebagai tanggal kalender agar tidak bergeser karena timezone.
  const rawDate = String(value).trim();
  const dateOnly = /^\d{4}-\d{2}-\d{2}/.test(rawDate)
    ? rawDate.slice(0, 10)
    : null;

  const dueDate = dateOnly
    ? new Date(`${dateOnly}T00:00:00`)
    : new Date(value);

  if (Number.isNaN(dueDate.getTime())) return "";

  const today = new Date();
  const todayUtc = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );
  const dueUtc = Date.UTC(
    dueDate.getFullYear(),
    dueDate.getMonth(),
    dueDate.getDate()
  );
  const diffDays = Math.round((dueUtc - todayUtc) / 86400000);

  if (diffDays < 0) return "bg-red-100/80 hover:bg-red-200/80";
  if (diffDays <= 7) return "bg-amber-100/80 hover:bg-amber-200/80";

  return "";
};

const formatRupiah = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
const formatNumber = (value) =>
  new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(
    Number(value) || 0
  );
const firstValue = (item, ...keys) => {
  for (const key of keys) {
    if (item?.[key] !== undefined && item?.[key] !== null && item?.[key] !== "")
      return item[key];
  }
  return null;
};
const getId = (item) => firstValue(item, "piutang_id", "id", "faktur_id");
const getCustomer = (item) => item?.nama_customer || "-";
const getCabang = (item) => item?.nama_cabang || "-";
const getDocumentDate = (item) =>
  firstValue(
    item,
    "document_date",
    "documentDate",
    "posting_date",
    "tanggal_faktur",
    "tanggal"
  ) || null;
const getStatus = (item) => {
  const hasTukarFaktur = Boolean(
    firstValue(
      item,
      "tukar_faktur_nama",
      "tukar_faktur_nip",
      "tukar_faktur_assigned_at",
      "tukar_faktur_id",
      "faktur_petugas_tukar_faktur_id"
    )
  );
  const hasPenagihan = Boolean(
    firstValue(
      item,
      "penagihan_nama",
      "penagihan_nip",
      "penagihan_assigned_at",
      "penagihan_id",
      "faktur_petugas_penagihan_id"
    )
  );

  if (hasTukarFaktur || hasPenagihan) return "SUDAH_DITUGASKAN";

  const raw = String(
    firstValue(item, "status_penugasan", "status", "assignment_status") || ""
  ).toUpperCase();

  return raw.includes("SUDAH") ||
    (raw.includes("DITUGASKAN") && raw !== "BELUM_DITUGASKAN")
    ? "SUDAH_DITUGASKAN"
    : "BELUM_DITUGASKAN";
};
const getTukarFakturNama = (item) =>
  firstValue(item, "tukar_faktur_nama", "nama_petugas_tukar_faktur", "tukar_faktur_petugas_nama", "tukar_faktur_nip", "nip_tukar_faktur");
const getTukarFakturNip = (item) =>
  firstValue(item, "tukar_faktur_nip", "nip_tukar_faktur", "tukar_faktur_petugas_nip");
const getTukarFakturAssignedAt = (item) =>
  firstValue(item, "tukar_faktur_assigned_at", "assigned_at_tukar_faktur", "tukar_faktur_tanggal_penugasan");
const getPenagihanNama = (item) =>
  firstValue(item, "penagihan_nama", "nama_petugas_penagihan", "penagihan_petugas_nama", "penagihan_nip", "nip_penagihan");
const getPenagihanNip = (item) =>
  firstValue(item, "penagihan_nip", "nip_penagihan", "penagihan_petugas_nip");
const getPenagihanAssignedAt = (item) =>
  firstValue(item, "penagihan_assigned_at", "assigned_at_penagihan", "penagihan_tanggal_penugasan");
const normalizeRow = (item, index, page, perPage) => ({
  ...item,
  piutang_id: getId(item),
  no_faktur:
    firstValue(item, "no_faktur", "nomor_faktur", "billing_no", "no_billing") ||
    "-",
  nama_customer: getCustomer(item),
  alamat: firstValue(item, "alamat", "customer_address") || "-",
  cabang_id: item?.cabang,
  cabang: getCabang(item),
  nama_sales: firstValue(item, "nama_sales") || "-",
  sales: firstValue(item, "sales") || "-",
  document_date: getDocumentDate(item),
  jatuh_tempo: firstValue(item, "jatuh_tempo", "due_date") || null,
  dpp: Number(firstValue(item, "dpp", "DPP") || 0),
  ppn: Number(firstValue(item, "ppn", "PPN") || 0),
  pph: Number(firstValue(item, "pph", "PPH") || 0),
  total_invoice:
    Number(firstValue(item, "dpp", "DPP") || 0) +
    Number(firstValue(item, "ppn", "PPN") || 0),
  saldo_piutang: Number(
    firstValue(item, "saldo_piutang", "outstanding", "saldo") || 0
  ),
  outstanding: Number(
    firstValue(item, "saldo_piutang", "outstanding", "saldo") || 0
  ),
  tukar_faktur_nama: getTukarFakturNama(item),
  tukar_faktur_nip: getTukarFakturNip(item),
  tukar_faktur_assigned_at: getTukarFakturAssignedAt(item),
  penagihan_nama: getPenagihanNama(item),
  penagihan_nip: getPenagihanNip(item),
  penagihan_assigned_at: getPenagihanAssignedAt(item),
  status: getStatus(item),
  No: (page - 1) * perPage + index + 1,
});

const statusConfig = {
  BELUM_DITUGASKAN: {
    label: "Belum Ditugaskan",
    icon: FaClock,
    className: "bg-amber-100 text-amber-700",
  },
  SUDAH_DITUGASKAN: {
    label: "Sudah Ditugaskan",
    icon: FaCheckCircle,
    className: "bg-green-100 text-green-700",
  },
};
const TablePenugasanFaktur = ({
  dimensionScreenW,
  check,
  loginAccess,
  reloadData,
  setReloadData,
}) => {
  const [tableData, setTableData] = useState([]);
  const [summaryData, setSummaryData] = useState({
    total_faktur: 0,
    belum_ditugaskan: 0,
    sudah_ditugaskan: 0,
    sudah_ditugaskan_tukar_faktur: 0,
    sudah_ditugaskan_penagihan: 0,
    faktur_kembali_tukar_faktur_accept: 0,
    faktur_kembali_tukar_faktur_reject: 0,
    faktur_kembali_tukar_faktur_menunggu: 0,
    faktur_kembali_penagihan_accept: 0,
    faktur_kembali_penagihan_reject: 0,
    faktur_kembali_penagihan_menunggu: 0,
    faktur_kembali_tukar_faktur: 0,
    faktur_kembali_penagihan: 0,
    faktur_kembali_kendala_customer: 0,
  });
  const [totalData, setTotalData] = useState(0);
  const [totalPage, setTotalPage] = useState(0);
  const [keyword, setKeyword] = useState("");
  const [searchKeyword, setSearchKeyword] = useState("");
  const [filterCabang, setFilterCabang] = useState([]);
  const [filterCustomer, setFilterCustomer] = useState([]);
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [filterStartDate, setFilterStartDate] = useState("");
  const [filterEndDate, setFilterEndDate] = useState("");
  const [filterAssignmentStartDate, setFilterAssignmentStartDate] = useState("");
  const [filterAssignmentEndDate, setFilterAssignmentEndDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [loading, setLoading] = useState(false);
  const [customerOptions, setCustomerOptions] = useState([]);
  const [loadingCustomerOptions, setLoadingCustomerOptions] = useState(false);
  const [cabangOptions, setCabangOptions] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [selectedCabang, setSelectedCabang] = useState(null);
  const [selectedRowData, setSelectedRowData] = useState({});
  const [selectedPetugas, setSelectedPetugas] = useState("");
  const [selectedJenisPenugasan, setSelectedJenisPenugasan] = useState("");
  const [selectedAction, setSelectedAction] = useState("");
  const [showAssignmentPanel, setShowAssignmentPanel] = useState(false);
  const [petugasOptions, setPetugasOptions] = useState([]);
  const [loadingPetugas, setLoadingPetugas] = useState(false);

  // History penugasan Tukar Faktur dan Penagihan
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [loadingHistoryPenugasan, setLoadingHistoryPenugasan] = useState(false);
  const [historyFaktur, setHistoryFaktur] = useState(null);
  const [historyTukarFaktur, setHistoryTukarFaktur] = useState([]);
  const [historyPenagihan, setHistoryPenagihan] = useState([]);

  const getReferensi = async () => {
    try {
      const refCabang = await storeSchema.actions.getReferensiByJenis(
        "cabang_id"
      );
      if (refCabang?.status === true) {
        setCabangOptions(
          (refCabang?.data || []).map((item) => ({
            label: item?.ur_ref,
            value: item?.kd_ref,
          }))
        );
      }
    } catch (error) {
      console.error("ERROR GET REFERENSI CABANG:", error);
    }
  };
  // =====================================================
  // GET CUSTOMER BERDASARKAN CABANG
  // Customer hanya aktif setelah cabang dipilih.
  // =====================================================
  useEffect(() => {
    let isMounted = true;

    const getDataCustomer = async () => {
      if (!filterCabang.length) {
        setCustomerOptions([]);
        setFilterCustomer([]);
        setLoadingCustomerOptions(false);
        return;
      }

      try {
        setLoadingCustomerOptions(true);

        const res = await storeSchema.actions.getDataPelanggan({
          page: 1,
          limit: 9999,
          cabang_id: filterCabang,
        });

        if (res?.status !== true) {
          throw new Error(
            res?.message || "Gagal mengambil data customer"
          );
        }

        const responseData = res?.data;
        const listData = Array.isArray(responseData)
          ? responseData
          : responseData?.list_data ||
          responseData?.data ||
          responseData?.rows ||
          [];

        const mappedCustomerOptions = listData
          .map((item) => {
            const kodeCustomer = item?.kode_customer;
            const namaCustomer = item?.name;

            return {
              label: `${kodeCustomer ?? ""}${namaCustomer ? ` - ${namaCustomer}` : ""
                }`,
              value: kodeCustomer,
            };
          })
          .filter(
            (item) =>
              item.value !== null &&
              item.value !== undefined &&
              String(item.value).trim() !== ""
          );

        if (isMounted) {
          setCustomerOptions(mappedCustomerOptions);

          // Hanya pertahankan customer yang masih sesuai cabang terpilih.
          setFilterCustomer((prev) =>
            prev.filter((value) =>
              mappedCustomerOptions.some(
                (option) =>
                  String(option.value) === String(value)
              )
            )
          );
        }
      } catch (error) {
        console.error(
          "ERROR GET CUSTOMER BERDASARKAN CABANG:",
          error
        );

        if (isMounted) {
          setCustomerOptions([]);
          setFilterCustomer([]);
          await swal.error(
            error?.message || "Gagal mengambil data customer"
          );
        }
      } finally {
        if (isMounted) {
          setLoadingCustomerOptions(false);
        }
      }
    };

    getDataCustomer();

    return () => {
      isMounted = false;
    };
  }, [filterCabang]);

  useEffect(() => {
    getReferensi();
  }, []);

  const getDataFakturPetugas = async () => {
    try {
      setLoading(true);
      const payload = {
        page: currentPage,
        limit: perPage,
        keyword: searchKeyword,
        sales_office: filterCabang.length ? filterCabang : "ALL",
        customer: filterCustomer.length ? filterCustomer : "ALL",
        status: selectedStatus,
        // Filter Document Date
        start_date: filterStartDate,
        end_date: filterEndDate,

        // Filter rentang Tanggal Penugasan (terpisah dari Document Date)
        assignment_start_date: filterAssignmentStartDate,
        assignment_end_date: filterAssignmentEndDate,
        kegiatan: "ALL",
      };
      const res = await storeSchema.actions.getDataFakturPetugas(payload);
      if (res?.status !== true)
        throw new Error(res?.message || "Gagal mengambil data faktur petugas");
      const responseData = res?.data || {};
      const list = responseData?.list_data || [];
      setTableData(
        list.map((item, index) =>
          normalizeRow(item, index, currentPage, perPage)
        )
      );
      setTotalData(Number(responseData?.total_data || 0));
      setTotalPage(Number(responseData?.total_halaman || 0));
      const summary = responseData?.summary || {};
      setSummaryData({
        total_faktur: Number(
          summary?.total_faktur ?? responseData?.total_data ?? 0
        ),
        belum_ditugaskan: Number(summary?.belum_ditugaskan || 0),
        sudah_ditugaskan: Number(summary?.sudah_ditugaskan || 0),
        sudah_ditugaskan_tukar_faktur: Number(
          summary?.sudah_ditugaskan_tukar_faktur || 0
        ),
        sudah_ditugaskan_penagihan: Number(
          summary?.sudah_ditugaskan_penagihan || 0
        ),
        faktur_kembali_tukar_faktur_accept: Number(
          summary?.faktur_kembali_tukar_faktur_accept || 0
        ),
        faktur_kembali_tukar_faktur_reject: Number(
          summary?.faktur_kembali_tukar_faktur_reject || 0
        ),
        faktur_kembali_tukar_faktur_menunggu: Number(
          summary?.faktur_kembali_tukar_faktur_menunggu || 0
        ),
        faktur_kembali_penagihan_accept: Number(
          summary?.faktur_kembali_penagihan_accept || 0
        ),
        faktur_kembali_penagihan_reject: Number(
          summary?.faktur_kembali_penagihan_reject || 0
        ),
        faktur_kembali_penagihan_menunggu: Number(
          summary?.faktur_kembali_penagihan_menunggu || 0
        ),
        faktur_kembali_tukar_faktur: Number(
          summary?.faktur_kembali_tukar_faktur || 0
        ),
        faktur_kembali_penagihan: Number(
          summary?.faktur_kembali_penagihan || 0
        ),
        faktur_kembali_kendala_customer: Number(
          summary?.faktur_kembali_kendala_customer || 0
        ),
      });
    } catch (error) {
      console.error("ERROR GET DATA FAKTUR PETUGAS:", error);
      setTableData([]);
      setTotalData(0);
      setTotalPage(0);
      setSummaryData({
        total_faktur: 0,
        belum_ditugaskan: 0,
        sudah_ditugaskan: 0,
        sudah_ditugaskan_tukar_faktur: 0,
        sudah_ditugaskan_penagihan: 0,
        faktur_kembali_tukar_faktur_accept: 0,
        faktur_kembali_tukar_faktur_reject: 0,
        faktur_kembali_tukar_faktur_menunggu: 0,
        faktur_kembali_penagihan_accept: 0,
        faktur_kembali_penagihan_reject: 0,
        faktur_kembali_penagihan_menunggu: 0,
        faktur_kembali_tukar_faktur: 0,
    faktur_kembali_penagihan: 0,
    faktur_kembali_kendala_customer: 0,
      });
      await swal.error(error?.message || "Gagal mengambil data faktur petugas");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    getDataFakturPetugas();
  }, [
    currentPage,
    perPage,
    searchKeyword,
    filterCabang,
    filterCustomer,
    selectedStatus,
    filterStartDate,
    filterEndDate,
    filterAssignmentStartDate,
    filterAssignmentEndDate,
  ]);
  useEffect(() => {
    if (!reloadData) return;
    if (currentPage === 1) getDataFakturPetugas();
    else setCurrentPage(1);
    if (setReloadData) setReloadData(false);
  }, [reloadData]);

  const handleSearch = () => {
    setCurrentPage(1);
    setSearchKeyword(keyword.trim());
  };
  const resetFilter = () => {
    setKeyword("");
    setSearchKeyword("");
    setFilterCabang([]);
    setFilterCustomer([]);
    setSelectedStatus("ALL");
    setFilterStartDate("");
    setFilterEndDate("");
    setFilterAssignmentStartDate("");
    setFilterAssignmentEndDate("");
    setCurrentPage(1);
    setSelectedIds([]);
    setSelectedCabang(null);
    setSelectedRowData({});
  };
  const handleRefresh = () => {
    setCurrentPage(1);
    if (setReloadData) setReloadData((prev) => !prev);
    else getDataFakturPetugas();
  };
  const selectedRows = selectedIds.map((id) => selectedRowData[id]).filter(Boolean);

  // Cek penugasan masing-masing jenis secara terpisah.
  const hasPetugasTukarFaktur = (item) =>
    Boolean(
      firstValue(
        item,
        "tukar_faktur_nama",
        "tukar_faktur_nip",
        "tukar_faktur_assigned_at",
        "tukar_faktur_id",
        "faktur_petugas_tukar_faktur_id"
      )
    );

  const hasPetugasPenagihan = (item) =>
    Boolean(
      firstValue(
        item,
        "penagihan_nama",
        "penagihan_nip",
        "penagihan_assigned_at",
        "penagihan_id",
        "faktur_petugas_penagihan_id"
      )
    );

  // Faktur hanya tidak bisa dipilih jika kedua jenis petugas sudah terisi.
  const isFullyAssigned = (item) =>
    hasPetugasTukarFaktur(item) && hasPetugasPenagihan(item);

  const isSelectable = (item) => Boolean(getId(item)) && !isFullyAssigned(item);

  // Tombol hanya aktif jika SEMUA faktur terpilih memenuhi kondisi.
  const canAssignTukarFaktur =
    selectedRows.length > 0 &&
    selectedRows.every((item) => !hasPetugasTukarFaktur(item));

  const canAssignPenagihan =
    selectedRows.length > 0 &&
    selectedRows.every((item) => !hasPetugasPenagihan(item));

  const canAssignBoth =
    selectedRows.length > 0 &&
    selectedRows.every(
      (item) =>
        !hasPetugasTukarFaktur(item) && !hasPetugasPenagihan(item)
    );
  const currentPageSelectableRows = tableData.filter(
    (item) =>
      isSelectable(item) &&
      (!selectedCabang || getCabang(item) === selectedCabang)
  );
  const currentPageSelectableIds = currentPageSelectableRows.map((item) => getId(item));
  const isAllSelected =
    currentPageSelectableIds.length > 0 &&
    currentPageSelectableIds.every((id) => selectedIds.includes(id));
  const handleSelectOne = (id) => {
    const item = tableData.find((row) => getId(row) === id);
    if (!item || !isSelectable(item)) return;
    const cabang = getCabang(item);
    if (selectedIds.includes(id)) {
      const nextIds = selectedIds.filter((x) => x !== id);
      setSelectedIds(nextIds);
      setSelectedRowData((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      if (nextIds.length === 0) setSelectedCabang(null);
      return;
    }
    if (selectedCabang && cabang !== selectedCabang) return;
    setSelectedCabang(cabang);
    setSelectedRowData((prev) => ({ ...prev, [id]: item }));
    setSelectedIds((prev) => [...prev, id]);
  };
  const handleSelectAll = () => { };
  const getListPetugas = async (rows = []) => {
    try {
      setLoadingPetugas(true);
      const cabangIds = [
        ...new Set(
          rows
            .map((item) => item?.cabang_id ?? item?.cabang)
            .filter((value) => value !== undefined && value !== null && value !== "")
            .map((value) => String(value))
        ),
      ];
      if (!cabangIds.length) {
        setPetugasOptions([]);
        return;
      }
      const responses = await Promise.all(
        cabangIds.map((cabangId) =>
          storeSchema.actions.getListUserManagement({
            page: 1,
            limit: 9999,
            role_id: "04",
            cabang_id: cabangId,
          })
        )
      );
      const users = responses.flatMap((response) =>
        response?.status === true ? response?.data?.list_data || [] : []
      );
      const uniqueUsers = [
        ...new Map(
          users
            .filter((item) => item?.nip)
            .map((item) => [
              String(item.nip),
              {
                label: `${item?.nama || "-"} - ${item?.nip}`,
                value: item.nip,
                nama: item?.nama || "-",
                nip: item.nip,
              },
            ])
        ).values(),
      ];
      setPetugasOptions(uniqueUsers);
    } catch (error) {
      console.error("ERROR GET LIST PETUGAS:", error);
      setPetugasOptions([]);
      await swal.error(error?.message || "Gagal mengambil data petugas");
    } finally {
      setLoadingPetugas(false);
    }
  };

  const openAssignment = async (action) => {
    if (selectedIds.length === 0) return;
    setSelectedAction(action);
    setSelectedPetugas("");
    setSelectedJenisPenugasan("");
    setShowAssignmentPanel(true);
    await getListPetugas(selectedRows);
  };
  const closeAssignment = () => {
    setSelectedPetugas("");
    setSelectedJenisPenugasan("");
    setSelectedAction("");
    setShowAssignmentPanel(false);
  };

  const handlePrintTandaTerima = () => {
    if (!selectedJenisPenugasan || !selectedPetugas) return;

    const petugas = petugasOptions.find(
      (item) => String(item.value) === String(selectedPetugas)
    );
    if (!petugas) return;

    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      swal.error("Tab cetak tidak dapat dibuka. Izinkan pop-up pada browser Anda.");
      return;
    }

    const escapeHtml = (value) =>
      String(value ?? "-").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      }[char]));

    const formatPrintDate = (value, separator = "/") => {
      if (!value) return "-";
      const raw = String(value).trim();
      const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
      const date = match
        ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
        : new Date(value);
      if (Number.isNaN(date.getTime())) return escapeHtml(value);
      const day = String(date.getDate()).padStart(2, "0");
      const month = String(date.getMonth() + 1).padStart(2, "0");
      return `${day}${separator}${month}${separator}${date.getFullYear()}`;
    };

    const formatPrintNumber = (value) =>
      new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(
        Number(value) || 0
      );

    const today = formatPrintDate(new Date(), ".");
    const roleLabel = selectedJenisPenugasan === "TUKAR_FAKTUR"
      ? "Petugas Tukar Faktur"
      : "Penagih";
    const branchName = getCabang(selectedRows[0]);
    const inkasoName =
      firstValue(loginAccess, "nama", "nama_user", "full_name", "username") ||
      "-";

    const rowsHtml = selectedRows.map((item, index) => `
      <tr>
        <td class="center">${index + 1}</td>
        <td class="center">${escapeHtml(item.no_faktur)}</td>
        <td class="center">${formatPrintDate(item.document_date)}</td>
        <td class="right">${formatPrintNumber(item.total_invoice)}</td>
        <td class="right">${formatPrintNumber(item.saldo_piutang)}</td>
        <td></td>
      </tr>
    `).join("");

    printWindow.document.open();
    printWindow.document.write(`<!DOCTYPE html>
      <html lang="id">
      <head>
        <meta charset="UTF-8" />
        <title>Nota Inkaso</title>
        <style>
          @page { size: A4 portrait; margin: 20px; }
          * { box-sizing: border-box; }
          body { margin: 0; color: #111; font-family: Arial, sans-serif; font-size: 11px; }
          .sheet { width: 100%; min-height: 0; padding: 0; }
          .detail thead { display: table-header-group; }
          .detail tr, .footer tr { break-inside: avoid; page-break-inside: avoid; }
          .footer { break-inside: avoid; page-break-inside: avoid; }
          h2 { margin: 0; text-align: center; font-size: 20px; text-decoration: underline; }
          .heading { position: relative; min-height: 125px; }
          .meta { width: 410px; margin: 16px 0 0 auto; display: grid; grid-template-columns: 145px 12px 1fr; row-gap: 6px; font-size: 12px; }
          table { width: 100%; border-collapse: collapse; table-layout: fixed; }
          .detail th { border: 1px solid #111; padding: 10px 5px; }
          .detail td { border: none; padding: 10px 5px; }
          .detail th { font-weight: bold; text-align: center; height: 48px; }
          .detail td { height: 30px; font-size: 9px; }
          .detail th:nth-child(1) { width: 7%; }
          .detail th:nth-child(2) { width: 12%; }
          .detail th:nth-child(3) { width: 13%; }
          .detail th:nth-child(4) { width: 14%; }
          .detail th:nth-child(5) { width: 18%; }
          .detail th:nth-child(6) { width: 36%; }
          .center { text-align: center; }
          .right { text-align: right; padding-right: 12px !important; }
          .footer { margin-top: 24px; }
          .footer td { border: 1px solid #111; vertical-align: top; padding: 9px 6px; }
          .handover { height: 95px; }
          .payment { height: 115px; }
          .signature { width: 52%; }
          .sign-grid { display: grid; grid-template-columns: 1fr 1fr; height: 100%; }
          .sign-cell { display: flex; flex-direction: column; justify-content: space-between; min-height: 80px; }
          .sign-name { margin-top: 48px; }
          .payment-grid { display: grid; grid-template-columns: 70px 1fr; line-height: 20px; }
          .payment-line { display: grid; grid-template-columns: 1fr 65%; }
          @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
        </style>
      </head>
      <body>
        <main class="sheet">
          <div class="heading">
            <h2>NOTA INKASO</h2>
            <div class="meta">
              <span>Nama Cabang</span><span>:</span><span>${escapeHtml(branchName)}</span>
              <span>Tanggal Penugasan</span><span>:</span><span>${today}</span>
              <span>${roleLabel}</span><span>:</span><span>${escapeHtml(petugas.nama)}</span>
            </div>
          </div>
          <table class="detail">
            <thead>
              <tr>
                <th>No</th>
                <th>No. Billing</th>
                <th>Posting Date</th>
                <th>Nilai Faktur</th>
                <th>Sisa Saldo Piutang</th>
                <th>Keterangan</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
          <table class="footer">
            <tr class="handover">
              <td style="width:48%">
                Faktur yang diserahkan<br /><br />
                Faktur yang dikembalikan
              </td>
              <td class="signature">
                <div class="sign-grid">
                  <div class="sign-cell">
                    <span>Petugas Inkaso</span>
                    <span class="sign-name">(${escapeHtml(inkasoName)})</span>
                  </div>
                  <div class="sign-cell">
                    <span>${roleLabel}</span>
                    <span class="sign-name">(${escapeHtml(petugas.nama)})</span>
                  </div>
                </div>
              </td>
            </tr>
            <tr class="payment">
              <td>
                <div class="payment-grid">
                  <span>Tertagih</span>
                  <div>
                    <div class="payment-line"><span>Uang Tunai</span><span>Rp.</span></div>
                    <div class="payment-line"><span>Transfer Bank</span><span>Rp.</span></div>
                    <div class="payment-line"><span>Giro/Cek Mundur</span><span>Rp.</span></div>
                    <div class="payment-line"><span>SSP</span><span>Rp.</span></div>
                  </div>
                </div>
              </td>
              <td>
                <div class="sign-grid">
                  <div class="sign-cell">
                    <span>TANDA TANGAN &amp; CAP KASIR</span>
                  </div>
                  <div class="sign-cell">
                    <span>${roleLabel}</span>
                    <span class="sign-name">(${escapeHtml(petugas.nama)})</span>
                  </div>
                </div>
              </td>
            </tr>
          </table>
        </main>
        <script>
          window.onafterprint = () => window.close();
          window.onload = () => window.print();
        </script>
      </body>
      </html>`);
    printWindow.document.close();
  };
  const handleAssignment = async () => {
    if (!selectedPetugas || !selectedAction) return;
    const petugas = petugasOptions.find(
      (item) => String(item.value) === String(selectedPetugas)
    );
    if (!petugas) return;
    try {
      setLoading(true);
      for (const item of selectedRows) {
        const payload = {
          piutang_id: getId(item),
          nip: petugas.nip,
          kegiatan: selectedAction,
          is_active: "Y",
          assigned_at: new Date(),
          created_by:
            loginAccess?.nip ||
            loginAccess?.username ||
            loginAccess?.user_id ||
            "SYSTEM",
        };
        await storeSchema.actions.insertFakturPetugas(payload);
      }
      await swal.success(`${selectedIds.length} faktur berhasil ditugaskan`);
      setSelectedIds([]);
      setSelectedCabang(null);
      setSelectedRowData({});
      closeAssignment();
      await getDataFakturPetugas();
    } catch (error) {
      console.error("ERROR INSERT FAKTUR PETUGAS:", error);
      await swal.error(error?.message || "Gagal melakukan penugasan faktur");
    } finally {
      setLoading(false);
    }
  };
  const normalizeHistoryList = (response) => {
    const data = response?.data;
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.list_data)) return data.list_data;
    if (Array.isArray(data?.history)) return data.history;
    if (Array.isArray(data?.data)) return data.data;
    return data ? [data] : [];
  };

  const openHistoryPenugasan = async (faktur) => {
    const piutangId = firstValue(faktur, "piutang_id", "id", "faktur_id");

    if (!piutangId) {
      await swal.error("piutang_id faktur tidak ditemukan.");
      return;
    }

    setHistoryFaktur(faktur);
    setHistoryTukarFaktur([]);
    setHistoryPenagihan([]);
    setShowHistoryModal(true);
    setLoadingHistoryPenugasan(true);

    try {
      const [resTukarFaktur, resPenagihan] = await Promise.all([
        storeSchema.actions.historyPenugasan({
          piutang_id: piutangId,
          kegiatan: "TUKAR_FAKTUR",
        }),
        storeSchema.actions.historyPenugasan({
          piutang_id: piutangId,
          kegiatan: "PENAGIHAN",
        }),
      ]);

      if (resTukarFaktur?.status !== true) {
        throw new Error(
          resTukarFaktur?.message || "Gagal mengambil history penugasan Tukar Faktur."
        );
      }
      if (resPenagihan?.status !== true) {
        throw new Error(
          resPenagihan?.message || "Gagal mengambil history penugasan Penagihan."
        );
      }

      setHistoryTukarFaktur(normalizeHistoryList(resTukarFaktur));
      setHistoryPenagihan(normalizeHistoryList(resPenagihan));
    } catch (error) {
      console.error("ERROR HISTORY PENUGASAN:", error);
      await swal.error(error?.message || "Gagal mengambil history penugasan.");
    } finally {
      setLoadingHistoryPenugasan(false);
    }
  };

  const closeHistoryPenugasan = () => {
    setShowHistoryModal(false);
    setHistoryFaktur(null);
    setHistoryTukarFaktur([]);
    setHistoryPenagihan([]);
  };

  const renderHistorySection = (title, kegiatan, histories, Icon, accent) => (
    <section className="rounded-xl border border-gray-200 bg-white p-4">
      <div className="mb-4 flex items-center gap-3">
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${accent}`}>
          <Icon />
        </div>
        <div>
          <h4 className="font-bold text-gray-800">{title}</h4>
          <p className="text-xs text-gray-500">Kegiatan: {kegiatan}</p>
        </div>
        <span className="badge badge-ghost ml-auto shrink-0">
          {histories.length} riwayat
        </span>
      </div>

      {loadingHistoryPenugasan ? (
        <div className="flex items-center justify-center gap-2 py-6 text-sm text-gray-500">
          <span className="loading loading-spinner loading-sm text-primary" />
          Memuat history...
        </div>
      ) : histories.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 px-4 py-6 text-center">
          <FaClipboardList className="mx-auto mb-2 text-xl text-gray-300" />
          <p className="text-sm font-medium text-gray-500">Belum ada history penugasan</p>
        </div>
      ) : (
        <ul className="steps steps-vertical w-full">
          {histories.map((history, index) => {
            const namaPetugas = firstValue(
              history,
              "nama",
              "nama_petugas",
              "petugas",
              "nama_user",
              "user_name",
              "nip"
            ) || "-";
            const nipPetugas = firstValue(history, "nip", "petugas_nip", "user_nip");
            const alasanPengembalian = firstValue(history, "alasan");
            const assignedAt = firstValue(
              history,
              "assigned_at",
              "tanggal_penugasan",
              "tanggal",
              "created_at",
              "updated_at"
            );
            const activeValue = String(
              firstValue(history, "is_active", "aktif", "status_aktif") || ""
            ).toUpperCase();
            const isActive = ["Y", "1", "AKTIF", "ACTIVE"].includes(activeValue);

            return (
              <li
                key={
                  history?.id ||
                  history?.penugasan_id ||
                  `${kegiatan}-${namaPetugas}-${assignedAt || index}`
                }
                className={`step ${isActive ? "step-success" : "step-neutral"} !grid !w-full !grid-cols-[2rem_minmax(0,1fr)] !items-start !gap-3 !text-left`}
                data-content={isActive ? "✓" : ""}
              >
                <div className="mb-5 min-w-0 w-full rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                        {kegiatan === "PENAGIHAN" ? "Petugas Penagihan" : "Petugas Tukar Faktur"}
                      </p>
                      <p className="mt-1 break-words text-sm font-bold text-gray-800">
                        {namaPetugas}
                      </p>
                      {nipPetugas && (
                        <p className="mt-1 text-xs text-gray-500">NIP: {nipPetugas}</p>
                      )}
                    </div>
                    <span className={`badge badge-sm ${isActive ? "badge-success" : "badge-ghost"}`}>
                      {isActive ? "Aktif" : "Tidak Aktif"}
                    </span>
                  </div>
                  <div className="mt-3 border-t border-gray-100 pt-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                      Tanggal Penugasan
                    </p>
                    <p className="mt-1 break-words text-sm text-gray-700">
                      {assignedAt ? formatDate(assignedAt) : "-"}
                      {assignedAt && !Number.isNaN(new Date(assignedAt).getTime())
                        ? ` ${new Date(assignedAt).toLocaleTimeString("id-ID", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}`
                        : ""}
                    </p>
                  </div>
                  {alasanPengembalian !== null && (
                    <div className="mt-3 border-t border-gray-100 pt-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                        {String(firstValue(history, "kd_status") || "").toUpperCase() === "C"
                          ? "Alasan Pengembalian - Pembatalan Penugasan"
                          : String(firstValue(history, "kd_status") || "").toUpperCase() === "K"
                            ? "Alasan Pengembalian - Kendala Customer"
                            : "Alasan Pengembalian"}
                      </p>
                      <p className="mt-1 whitespace-pre-wrap break-words text-sm text-gray-700">
                        {alasanPengembalian}
                      </p>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );

  const renderStatus = (status) => {
    const config = statusConfig[status];
    if (!config) return <span className="text-gray-400">-</span>;
    const Icon = config.icon;
    return (
      <span
        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${config.className}`}
      >
        <Icon />
        {config.label}
      </span>
    );
  };
  const startIndex = totalData > 0 ? (currentPage - 1) * perPage + 1 : 0;
  const endIndex = Math.min(currentPage * perPage, totalData);
  const headerTable = [
    { label: "No", icon: <span>#</span> },
    { label: "No. Faktur", icon: <FaFileInvoiceDollar /> },
    { label: "Customer", icon: <FaBuilding /> },
    { label: "Cabang", icon: <FaBuilding /> },
    { label: "Salesman", icon: <FaUser /> },
    { label: "Document Date", icon: <FaCalendarAlt /> },
    { label: "Jatuh Tempo", icon: <FaCalendarAlt /> },
    { label: "DPP", icon: <FaFileInvoiceDollar /> },
    { label: "PPN", icon: <FaFileInvoiceDollar /> },
    { label: "PPh", icon: <FaFileInvoiceDollar /> },
    { label: "Total Invoice", icon: <FaFileInvoiceDollar /> },
    { label: "Saldo Piutang", icon: <FaFileInvoiceDollar /> },
    { label: "Petugas Tukar Faktur", icon: <FaExchangeAlt /> },
    { label: "Petugas Penagihan", icon: <FaRoute /> },
    // { label: "Status", icon: <FaCheckCircle /> },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row justify-between gap-4 items-stretch lg:items-center">
          <div className="flex items-center w-full lg:w-[460px] h-12 px-2 border border-gray-300 rounded-full bg-white shadow-sm focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/20">
            <FaSearch className="ml-3 shrink-0 text-base text-gray-400" />
            <input
              type="text"
              placeholder="Cari billing / customer / sales..."
              className="h-full min-w-0 flex-1 border-0 bg-transparent px-2 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-0"
              value={keyword}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSearch();
              }}
              onChange={(e) => setKeyword(e.target.value)}
            />
            <button
              type="button"
              onClick={handleSearch}
              title="Cari"
              aria-label="Cari"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-white hover:opacity-90"
            >
              <FaSearch className="text-sm" />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetFilter}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full border border-gray-200 bg-white text-gray-600 text-sm font-semibold hover:bg-gray-50"
            >
              <FaFilter />
              Reset Filter
            </button>
            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full border border-gray-200 bg-white text-gray-600 text-sm font-semibold hover:bg-gray-50"
            >
              <FaSyncAlt />
              Refresh
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-full min-w-[190px] sm:w-[220px]">
            <label className="mb-1 block text-xs font-medium text-gray-600">
              Cabang
            </label>
            <Select
              isMulti
              options={cabangOptions}
              value={getSelectedFilterOptions(cabangOptions, filterCabang)}
              onChange={(selected) => {
                setCurrentPage(1);
                setFilterCabang((selected || []).map((item) => item.value));
              }}
              placeholder="Semua Cabang"
              closeMenuOnSelect={false}
              hideSelectedOptions={false}
              components={filterSelectComponents}
              styles={filterSelectStyles}
            />
          </div>
          <div className="w-full min-w-[190px] sm:w-[220px]">
            <label className="mb-1 block text-xs font-medium text-gray-600">
              Customer
            </label>
            <Select
              isMulti
              options={customerOptions}
              value={getSelectedFilterOptions(customerOptions, filterCustomer)}
              onChange={(selected) => {
                setCurrentPage(1);
                setFilterCustomer((selected || []).map((item) => item.value));
              }}
              placeholder={
                !filterCabang.length
                  ? "Pilih Cabang Dahulu"
                  : loadingCustomerOptions
                    ? "Memuat Data..."
                    : "Semua Customer"
              }
              isDisabled={!filterCabang.length || loadingCustomerOptions}
              isLoading={loadingCustomerOptions}
              closeMenuOnSelect={false}
              hideSelectedOptions={false}
              components={filterSelectComponents}
              styles={filterSelectStyles}
              noOptionsMessage={() =>
                !filterCabang.length
                  ? "Pilih cabang terlebih dahulu"
                  : "Customer tidak ditemukan"
              }
            />
          </div>
          <div className="w-full min-w-[190px] sm:w-[220px]">
            <label className="mb-1 block text-xs font-medium text-gray-600">
              Status
            </label>
            <Select
              options={[
                { label: "Semua Status", value: "ALL" },
                { label: "Belum Ditugaskan", value: "BELUM_DITUGASKAN" },
                { label: "Sudah Ditugaskan Tukar Faktur", value: "SUDAH_DITUGASKAN_TUKAR_FAKTUR" },
                { label: "Sudah Ditugaskan Penagihan", value: "SUDAH_DITUGASKAN_PENAGIHAN" },
                {
                  label: "Menunggu (Tukar Faktur)",
                  value: "TUKAR_FAKTUR_MENUNGGU",
                },
                {
                  label: "Menunggu (Penagihan)",
                  value: "PENAGIHAN_MENUNGGU",
                },
                {
                  label: "Tukar Faktur (Accept)",
                  value: "TUKAR_FAKTUR_ACCEPT",
                },
                {
                  label: "Tukar Faktur (Reject)",
                  value: "TUKAR_FAKTUR_REJECT",
                },
                {
                  label: "Penagihan (Accept)",
                  value: "PENAGIHAN_ACCEPT",
                },
                {
                  label: "Penagihan (Reject)",
                  value: "PENAGIHAN_REJECT",
                },
                {
                  label: "Faktur Kembali Saat Tukar Faktur Karena Kendala Customer",
                  value: "FAKTUR_KEMBALI_1",
                },
                {
                  label: "Faktur Kembali Saat Penagihan Karena Kendala Customer",
                  value: "FAKTUR_KEMBALI_2",
                },
              ]}
              value={[
                { label: "Semua Status", value: "ALL" },
                { label: "Belum Ditugaskan", value: "BELUM_DITUGASKAN" },
                { label: "Sudah Ditugaskan Tukar Faktur", value: "SUDAH_DITUGASKAN_TUKAR_FAKTUR" },
                { label: "Sudah Ditugaskan Penagihan", value: "SUDAH_DITUGASKAN_PENAGIHAN" },
                {
                  label: "Menunggu (Tukar Faktur)",
                  value: "TUKAR_FAKTUR_MENUNGGU",
                },
                {
                  label: "Menunggu (Penagihan)",
                  value: "PENAGIHAN_MENUNGGU",
                },
                {
                  label: "Tukar Faktur (Accept)",
                  value: "TUKAR_FAKTUR_ACCEPT",
                },
                {
                  label: "Tukar Faktur (Reject)",
                  value: "TUKAR_FAKTUR_REJECT",
                },
                {
                  label: "Penagihan (Accept)",
                  value: "PENAGIHAN_ACCEPT",
                },
                {
                  label: "Penagihan (Reject)",
                  value: "PENAGIHAN_REJECT",
                },
                {
                  label: "Faktur Kembali Saat Tukar Faktur Karena Kendala Customer",
                  value: "FAKTUR_KEMBALI_1",
                },
                {
                  label: "Faktur Kembali Saat Penagihan Karena Kendala Customer",
                  value: "FAKTUR_KEMBALI_2",
                },
              ].find((item) => item.value === selectedStatus)}
              onChange={(selected) => {
                setCurrentPage(1);
                setSelectedStatus(selected?.value || "ALL");
              }}
              placeholder="Semua Status"
              styles={filterSelectStyles}
            />
          </div>
          <div className="w-full sm:w-auto">
            <label className="mb-1 block text-xs font-medium text-gray-600">
              Document Date
            </label>
            <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-full px-3 h-9 shadow-sm">
              <FaCalendarAlt className="text-primary text-sm" />
              <input
                type="date"
                value={filterStartDate}
                max={filterEndDate || undefined}
                onChange={(e) => {
                  setCurrentPage(1);
                  setFilterStartDate(e.target.value);
                }}
                className="h-full text-sm bg-transparent outline-none text-gray-600 w-[125px]"
              />
              <span className="text-gray-300">-</span>
              <input
                type="date"
                value={filterEndDate}
                min={filterStartDate || undefined}
                onChange={(e) => {
                  setCurrentPage(1);
                  setFilterEndDate(e.target.value);
                }}
                className="h-full text-sm bg-transparent outline-none text-gray-600 w-[125px]"
              />
            </div>
          </div>
          <div className="w-full sm:w-auto">
            <label className="mb-1 block text-xs font-medium text-gray-600">
              Tanggal Penugasan
            </label>
            <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-full px-3 h-9 shadow-sm">
              <FaCalendarAlt className="text-primary text-sm" />
              <input
                type="date"
                value={filterAssignmentStartDate}
                max={filterAssignmentEndDate || undefined}
                onChange={(e) => {
                  setCurrentPage(1);
                  setFilterAssignmentStartDate(e.target.value);
                }}
                className="h-full text-sm bg-transparent outline-none text-gray-600 w-[125px]"
                aria-label="Tanggal penugasan awal"
              />
              <span className="text-gray-300">-</span>
              <input
                type="date"
                value={filterAssignmentEndDate}
                min={filterAssignmentStartDate || undefined}
                onChange={(e) => {
                  setCurrentPage(1);
                  setFilterAssignmentEndDate(e.target.value);
                }}
                className="h-full text-sm bg-transparent outline-none text-gray-600 w-[125px]"
                aria-label="Tanggal penugasan akhir"
              />
            </div>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch">
        {/* Total Faktur */}
        <div className="min-h-[164px] h-full rounded-2xl bg-gradient-to-br from-blue-50 to-white border border-blue-100 p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-blue-700">Total Faktur</p>
              <p className="mt-2 text-3xl font-bold tracking-tight text-blue-950">
                {formatNumber(summaryData.total_faktur)}
              </p>
            </div>
            <div className="w-11 h-11 shrink-0 rounded-xl bg-blue-100 flex items-center justify-center">
              <FaClipboardList className="text-blue-600 text-lg" />
            </div>
          </div>
          <p className="text-xs text-blue-600">Seluruh faktur yang diterima</p>
        </div>

        {/* Belum Ditugaskan */}
        <div className="min-h-[164px] h-full rounded-2xl bg-gradient-to-br from-amber-50 to-white border border-amber-100 p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-amber-700">Belum Ditugaskan</p>
              <p className="mt-2 text-3xl font-bold tracking-tight text-amber-950">
                {formatNumber(summaryData.belum_ditugaskan)}
              </p>
            </div>
            <div className="w-11 h-11 shrink-0 rounded-xl bg-amber-100 flex items-center justify-center">
              <FaClock className="text-amber-600 text-lg" />
            </div>
          </div>
          <p className="text-xs text-amber-600">Belum memiliki penugasan aktif</p>
        </div>

        {/* Faktur Kembali */}
        <div className="min-h-[164px] h-full rounded-2xl bg-gradient-to-br from-rose-50 to-white border border-rose-100 p-5 shadow-sm flex flex-col">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <p className="text-sm font-semibold text-rose-800">Faktur Kembali</p>
              <p className="text-xs text-rose-600 mt-0.5">Karena kendala customer</p>
            </div>
            <div className="w-11 h-11 shrink-0 rounded-xl bg-rose-100 flex items-center justify-center">
              <FaTimes className="text-rose-600 text-lg" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 mt-auto">
            <div className="min-w-0 rounded-xl bg-white/90 border border-orange-100 p-3">
              <p className="text-xs font-semibold text-orange-700 truncate">Tukar Faktur</p>
              <p className="mt-1 text-2xl leading-none font-bold text-orange-800">
                {formatNumber(summaryData.faktur_kembali_tukar_faktur)}
              </p>
            </div>
            <div className="min-w-0 rounded-xl bg-white/90 border border-blue-100 p-3">
              <p className="text-xs font-semibold text-blue-700 truncate">Penagihan</p>
              <p className="mt-1 text-2xl leading-none font-bold text-blue-800">
                {formatNumber(summaryData.faktur_kembali_penagihan)}
              </p>
            </div>
          </div>
        </div>

        {/* Sudah Ditugaskan */}
        <div className="min-h-[164px] h-full rounded-2xl bg-gradient-to-br from-emerald-50 to-white border border-emerald-100 p-5 shadow-sm flex flex-col">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <p className="text-sm font-semibold text-emerald-800">Sudah Ditugaskan</p>
              <p className="mt-2 text-3xl font-bold tracking-tight text-emerald-950">
                {formatNumber(summaryData.sudah_ditugaskan)}
              </p>
            </div>
            <div className="w-11 h-11 shrink-0 rounded-xl bg-emerald-100 flex items-center justify-center">
              <FaCheckCircle className="text-emerald-600 text-lg" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 mt-auto">
            <div className="min-w-0 rounded-xl bg-white/90 border border-orange-100 p-3">
              <p className="text-xs font-semibold text-orange-700 truncate">Tukar Faktur</p>
              <p className="mt-1 text-xl leading-none font-bold text-orange-800">
                {formatNumber(summaryData.sudah_ditugaskan_tukar_faktur)}
              </p>
            </div>
            <div className="min-w-0 rounded-xl bg-white/90 border border-blue-100 p-3">
              <p className="text-xs font-semibold text-blue-700 truncate">Penagihan</p>
              <p className="mt-1 text-xl leading-none font-bold text-blue-800">
                {formatNumber(summaryData.sudah_ditugaskan_penagihan)}
              </p>
            </div>
          </div>
        </div>

        {/* Penugasan Tukar Faktur */}
        <div className="min-h-[164px] h-full rounded-2xl bg-white border border-gray-200 p-5 shadow-sm flex flex-col">
          <div className="flex items-center justify-between gap-3 mb-4">
            <p className="text-sm font-semibold text-gray-800">Penugasan Tukar Faktur</p>
            <div className="w-11 h-11 shrink-0 rounded-xl bg-orange-100 flex items-center justify-center">
              <FaExchangeAlt className="text-orange-600 text-lg" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 mt-auto">
            <div className="min-w-0 rounded-xl bg-amber-50 border border-amber-100 p-3">
              <p className="text-[11px] font-semibold text-amber-700">Menunggu</p>
              <p className="mt-1 text-xl leading-none font-bold text-amber-800">
                {formatNumber(summaryData.faktur_kembali_tukar_faktur_menunggu)}
              </p>
            </div>
            <div className="min-w-0 rounded-xl bg-emerald-50 border border-emerald-100 p-3">
              <p className="text-[11px] font-semibold text-emerald-700">Accept</p>
              <p className="mt-1 text-xl leading-none font-bold text-emerald-800">
                {formatNumber(summaryData.faktur_kembali_tukar_faktur_accept)}
              </p>
            </div>
            <div className="min-w-0 rounded-xl bg-rose-50 border border-rose-100 p-3">
              <p className="text-[11px] font-semibold text-rose-700">Reject</p>
              <p className="mt-1 text-xl leading-none font-bold text-rose-800">
                {formatNumber(summaryData.faktur_kembali_tukar_faktur_reject)}
              </p>
            </div>
          </div>
        </div>

        {/* Penugasan Penagihan */}
        <div className="min-h-[164px] h-full rounded-2xl bg-white border border-gray-200 p-5 shadow-sm flex flex-col">
          <div className="flex items-center justify-between gap-3 mb-4">
            <p className="text-sm font-semibold text-gray-800">Penugasan Penagihan</p>
            <div className="w-11 h-11 shrink-0 rounded-xl bg-blue-100 flex items-center justify-center">
              <FaRoute className="text-blue-600 text-lg" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 mt-auto">
            <div className="min-w-0 rounded-xl bg-amber-50 border border-amber-100 p-3">
              <p className="text-[11px] font-semibold text-amber-700">Menunggu</p>
              <p className="mt-1 text-xl leading-none font-bold text-amber-800">
                {formatNumber(summaryData.faktur_kembali_penagihan_menunggu)}
              </p>
            </div>
            <div className="min-w-0 rounded-xl bg-emerald-50 border border-emerald-100 p-3">
              <p className="text-[11px] font-semibold text-emerald-700">Accept</p>
              <p className="mt-1 text-xl leading-none font-bold text-emerald-800">
                {formatNumber(summaryData.faktur_kembali_penagihan_accept)}
              </p>
            </div>
            <div className="min-w-0 rounded-xl bg-rose-50 border border-rose-100 p-3">
              <p className="text-[11px] font-semibold text-rose-700">Reject</p>
              <p className="mt-1 text-xl leading-none font-bold text-rose-800">
                {formatNumber(summaryData.faktur_kembali_penagihan_reject)}
              </p>
            </div>
          </div>
        </div>
      </div>
      {selectedIds.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-blue-50 border border-blue-200 rounded-xl px-4 py-3">
          <div className="flex items-center gap-2 text-sm text-blue-900">
            <FaCheckDouble />
            <span>
              <b>{selectedIds.length}</b> faktur dipilih
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedIds([]);
                setSelectedCabang(null);
                setSelectedRowData({});
              }}
              className="px-4 py-2 rounded-full border border-gray-300 bg-white text-gray-600 text-sm font-semibold hover:bg-gray-100"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={!canAssignPenagihan}
              onClick={() => openAssignment("PENAGIHAN")}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary text-white text-sm font-semibold hover:opacity-90 shadow-md disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed disabled:shadow-none"
            >
              <FaRoute />
              Penagihan ({selectedIds.length})
            </button>
            <button
              type="button"
              disabled={!canAssignTukarFaktur}
              onClick={() => openAssignment("TUKAR_FAKTUR")}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 shadow-md disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed disabled:shadow-none"
            >
              <FaExchangeAlt />
              Tukar Faktur ({selectedIds.length})
            </button>
            <button
              type="button"
              disabled={!canAssignBoth}
              onClick={() => openAssignment("tukar_faktur_penagihan")}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 shadow-md disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed disabled:shadow-none"
            >
              <FaExchangeAlt />
              <FaRoute />
              Tukar Faktur &amp; Penagihan ({selectedIds.length})
            </button>
            <button
              type="button"
              onClick={() => openAssignment("CETAK_TANDA_TERIMA")}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 shadow-md"
            >
              <FaPrint />
              Cetak Tanda Terima ({selectedIds.length})
            </button>
          </div>
        </div>
      )}
      <div className={dimensionScreenW < 768 && check ? "bringToBack" : ""}>
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200">
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-gray-200 bg-white px-4 py-4 shadow-sm">
            <span className="text-sm font-bold text-gray-800">
              KETERANGAN WARNA:
            </span>

            <div className="inline-flex items-center gap-2 rounded-lg border border-red-300 bg-red-100 px-3 py-2">
              <span className="h-4 w-4 shrink-0 rounded border-2 border-red-500 bg-red-300" />
              <span className="text-sm font-bold text-red-800">
                Merah: Sudah melewati tanggal jatuh tempo 
              </span>
            </div>

            <div className="inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-100 px-3 py-2">
              <span className="h-4 w-4 shrink-0 rounded border-2 border-amber-500 bg-amber-300" />
              <span className="text-sm font-bold text-amber-800">
                Kuning: Jatuh tempo dalam 7 hari ke depan
              </span>
            </div>
          </div>
          <div className="overflow-auto max-h-[65vh]">
            <table className="table w-full">
              <thead className="bg-primary text-white sticky top-0 text-[13px] z-10">
                <tr>
                  <th>#</th>
                  {/*
                  <th className="px-4 py-3 w-12">
                    <label
                      className={`flex items-center justify-center w-9 h-9 rounded-full border cursor-pointer transition ${
                        isAllSelected
                          ? "bg-blue-50 border-primary text-primary"
                          : "bg-white border-gray-300 text-gray-400 hover:bg-blue-50 hover:text-primary"
                      } ${currentPageSelectableIds.length === 0 ? "opacity-50 cursor-not-allowed" : ""}`}
                      title={
                        currentPageSelectableIds.length === 0
                          ? "Tidak ada faktur yang dapat dipilih"
                          : isAllSelected
                            ? "Batalkan semua pilihan"
                            : selectedCabang
                              ? `Pilih semua faktur cabang ${selectedCabang}`
                              : "Pilih semua faktur"
                      }
                    >
                      <input
                        type="checkbox"
                        className="hidden"
                        checked={isAllSelected}
                        disabled={currentPageSelectableIds.length === 0}
                        onChange={handleSelectAll}
                      />
                      {isAllSelected ? (
                        <FaCheckCircle />
                      ) : (
                        <span className="w-4 h-4 rounded border border-current" />
                      )}
                    </label>
                  </th>
                  */}
                  {headerTable.map((h, i) => (
                    <th key={i} className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2 font-semibold">
                        <span>{h.icon}</span>
                        {h.label}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={headerTable.length + 1}
                      className="text-center py-16 text-gray-500"
                    >
                      <span className="loading loading-spinner loading-md text-primary" />
                      <div className="mt-2">Memuat data...</div>
                    </td>
                  </tr>
                ) : tableData.length === 0 ? (
                  <tr>
                    <td
                      colSpan={headerTable.length + 1}
                      className="text-center py-16 text-gray-500"
                    >
                      <FaClipboardList className="text-4xl text-gray-300 mx-auto mb-3" />
                      Tidak ada data faktur
                    </td>
                  </tr>
                ) : (
                  tableData.map((v, i) => {
                    const id = getId(v);
                    return (
                      <tr
                        key={id || i}
                        className={`transition duration-200 border-b ${getDueDateRowClass(v.jatuh_tempo) ||
                          (selectedIds.includes(id)
                            ? "bg-blue-50"
                            : "hover:bg-blue-50")
                          }`}
                      >
                        <td className="px-4 py-3">
                          <div className="flex flex-row items-center gap-1 justify-center">
                            {loginAccess?.role_id !== '06' && (
                              <label
                                className={`flex items-center justify-center w-9 h-9 rounded-full border transition ${selectedIds.includes(id)
                                  ? "bg-blue-50 border-primary text-primary cursor-pointer"
                                  : isSelectable(v)
                                    ? "bg-white border-gray-300 text-gray-400 hover:bg-blue-50 hover:text-primary cursor-pointer"
                                    : "bg-gray-100 border-gray-200 text-gray-300 cursor-not-allowed"
                                  }`}
                                title={
                                  isFullyAssigned(v)
                                    ? "Petugas Tukar Faktur dan Penagihan sudah ditugaskan"
                                    : selectedIds.length > 0 &&
                                      getCabang(v) !== selectedCabang
                                      ? `Cabang harus sama dengan ${selectedCabang}`
                                      : selectedIds.includes(id)
                                        ? "Batalkan pilihan"
                                        : "Pilih faktur"
                                }
                              >
                                <input
                                  type="checkbox"
                                  className="hidden"
                                  checked={selectedIds.includes(id)}
                                  disabled={!isSelectable(v) || (selectedIds.length > 0 && getCabang(v) !== selectedCabang)}
                                  onChange={() => handleSelectOne(id)}
                                />
                                {selectedIds.includes(id) ? (
                                  <FaCheck />
                                ) : (
                                  <span className="w-4 h-4 rounded border border-current" />
                                )}
                              </label>
                            )}
                            <button
                              type="button"
                              onClick={() => openHistoryPenugasan(v)}
                              title="History Penugasan"
                              aria-label="History Penugasan"
                              className="flex h-9 w-9 items-center justify-center rounded-full border border-blue-200 bg-blue-50 text-blue-700 transition hover:bg-blue-100"
                            >
                              <FaEye />
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-semibold text-gray-700">
                          {(currentPage - 1) * perPage + i + 1}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center">
                              <FaFileInvoiceDollar className="text-primary" />
                            </div>
                            <span className="font-semibold text-primary">
                              {v.no_faktur}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3 min-w-[220px]">
                            <div className="w-9 h-9 rounded-full bg-blue-50 text-primary flex items-center justify-center">
                              <FaBuilding />
                            </div>
                            <p className="font-semibold text-gray-700">
                              {v.nama_customer}
                            </p>
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-2 text-sm text-gray-600">
                            <FaBuilding className="text-primary" />
                            {v.cabang}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex flex-col leading-tight">
                            <span className="text-sm font-semibold text-gray-700">
                              {v.nama_sales}
                            </span>
                            <span className="text-xs text-gray-400">
                              {v.sales}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-2 text-sm text-gray-600">
                            <FaCalendarAlt className="text-primary" />
                            {formatDate(v.document_date)}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-2 text-sm text-gray-600">
                            <FaCalendarAlt className="text-orange-500" />
                            {formatDate(v.jatuh_tempo)}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap font-semibold text-gray-700">
                          {formatRupiah(v.dpp)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap font-semibold text-blue-600">
                          {formatRupiah(v.ppn)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap font-semibold text-purple-600">
                          {formatRupiah(v.pph)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap font-bold text-gray-800">
                          {formatRupiah(v.total_invoice)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap font-bold text-red-600">
                          {formatRupiah(v.saldo_piutang)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {v.tukar_faktur_nama ? (
                            <div className="flex items-center gap-2 min-w-[190px]">
                              <div className="w-8 h-8 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                                <FaExchangeAlt className="text-xs" />
                              </div>
                              <div className="leading-tight">
                                <p className="font-semibold text-gray-700 text-sm">
                                  {v.tukar_faktur_nama}
                                  <br />
                                  <span className="text-[11px] font-normal text-gray-400">
                                    {formatDate(v.tukar_faktur_assigned_at)}
                                  </span>
                                </p>
                              </div>
                            </div>
                          ) : (
                            <span className="text-xs text-gray-400">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {v.penagihan_nama ? (
                            <div className="flex items-center gap-2 min-w-[190px]">
                              <div className="w-8 h-8 rounded-lg bg-blue-50 text-primary flex items-center justify-center shrink-0">
                                <FaRoute className="text-xs" />
                              </div>
                              <div className="leading-tight">
                                <p className="font-semibold text-gray-700 text-sm">
                                  {v.penagihan_nama}
                                  <br />
                                  <span className="text-[11px] font-normal text-gray-400">
                                    {formatDate(v.penagihan_assigned_at)}
                                  </span>
                                </p>
                              </div>
                            </div>
                          ) : (
                            <span className="text-xs text-gray-400">-</span>
                          )}
                        </td>
                        {/* <td className="px-4 py-3">{renderStatus(v.status)}</td> */}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <div className="border-t border-gray-100 bg-slate-50 py-4 px-5">
            <div className="flex flex-col lg:flex-row gap-4 lg:items-center lg:justify-between">
              <div className="flex items-center gap-5 flex-wrap">
                <div className="text-sm text-gray-600">
                  Showing <span className="font-semibold">{startIndex}</span> to{" "}
                  <span className="font-semibold">{endIndex}</span> of{" "}
                  <span className="font-semibold">{totalData}</span> entries
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600">Rows:</span>
                  <select
                    className="select select-bordered select-sm bg-white rounded-full"
                    value={perPage}
                    onChange={(e) => {
                      setCurrentPage(1);
                      setPerPage(parseInt(e.target.value));
                    }}
                  >
                    <option value="5">5</option>
                    <option value="10">10</option>
                    <option value="25">25</option>
                    <option value="50">50</option>
                  </select>
                </div>
              </div>
              {totalPage > 0 && (
                <ReactPaginate
                  breakLabel="..."
                  previousLabel="←"
                  nextLabel="→"
                  pageCount={totalPage}
                  onPageChange={(e) => setCurrentPage(e.selected + 1)}
                  forcePage={currentPage - 1}
                  className="flex items-center gap-2"
                  activeClassName="!bg-primary !text-white !border-primary"
                  pageClassName="min-w-9 h-9 border border-gray-300 rounded-full flex items-center justify-center bg-white hover:bg-blue-50"
                  pageLinkClassName="w-full h-full flex items-center justify-center px-3"
                  previousClassName="min-w-9 h-9 border border-gray-300 rounded-full bg-white"
                  nextClassName="min-w-9 h-9 border border-gray-300 rounded-full bg-white"
                  previousLinkClassName="w-full h-full flex items-center justify-center"
                  nextLinkClassName="w-full h-full flex items-center justify-center"
                  breakClassName="px-2 text-gray-500"
                  disabledClassName="opacity-50 cursor-not-allowed"
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {showHistoryModal && (
        <div
          className="fixed inset-0 z-[510] flex items-center justify-center bg-black/40 p-3 backdrop-blur-sm sm:p-5"
          onClick={closeHistoryPenugasan}
        >
          <div
            className="flex max-h-[90dvh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between gap-3 bg-primary px-5 py-4 text-white sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
                  <FaEye />
                </div>
                <div className="min-w-0">
                  <h3 className="text-lg font-bold">History Penugasan</h3>
                  <p className="mt-1 truncate text-xs text-white/80">
                    {historyFaktur?.no_faktur || historyFaktur?.nama_customer || "Detail riwayat penugasan"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeHistoryPenugasan}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition hover:bg-white/10"
                title="Tutup"
              >
                <FaTimes />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto bg-gray-50 p-4 sm:p-6">
              <div className="flex flex-row items-start gap-4">
                <div className="min-w-0 flex-1">
                  {renderHistorySection(
                    "History Penugasan Tukar Faktur",
                    "TUKAR_FAKTUR",
                    historyTukarFaktur,
                    FaExchangeAlt,
                    "bg-orange-50 text-orange-600"
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  {renderHistorySection(
                    "History Penugasan Penagihan",
                    "PENAGIHAN",
                    historyPenagihan,
                    FaRoute,
                    "bg-blue-50 text-blue-600"
                  )}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 justify-end border-t bg-white px-5 py-4 sm:px-6">
              <button
                type="button"
                onClick={closeHistoryPenugasan}
                className="rounded-full border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-100"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {showAssignmentPanel && (
        <div
          className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
          onClick={closeAssignment}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-primary px-5 sm:px-6 py-4 text-white shrink-0">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                    {selectedAction === "TUKAR_FAKTUR" ? (
                      <FaExchangeAlt />
                    ) : selectedAction === "tukar_faktur_penagihan" ? (
                      <span className="flex items-center gap-1"><FaExchangeAlt /><FaRoute /></span>
                    ) : selectedAction === "CETAK_TANDA_TERIMA" ? (
                      <FaPrint />
                    ) : (
                      <FaRoute />
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-lg">
                      {selectedAction === "TUKAR_FAKTUR"
                        ? "Penugasan Tukar Faktur"
                        : selectedAction === "tukar_faktur_penagihan"
                          ? "Penugasan Tukar Faktur & Penagihan"
                          : selectedAction === "CETAK_TANDA_TERIMA"
                            ? "Cetak Tanda Terima"
                            : "Penugasan Penagihan"}
                    </h3>
                    <p className="text-xs text-white/70">
                      {selectedIds.length} faktur {selectedAction === "CETAK_TANDA_TERIMA" ? "akan dicetak" : "akan ditugaskan"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeAssignment}
                  className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20"
                >
                  <FaTimes />
                </button>
              </div>
            </div>
            <div className="p-5 overflow-y-auto flex-1">
              {selectedAction === "CETAK_TANDA_TERIMA" && (
                <div className="mb-5">
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Jenis Penugasan
                  </label>
                  <Select
                    options={[
                      { label: "Penagihan", value: "PENAGIHAN" },
                      { label: "Tukar Faktur", value: "TUKAR_FAKTUR" },
                    ]}
                    value={[
                      { label: "Penagihan", value: "PENAGIHAN" },
                      { label: "Tukar Faktur", value: "TUKAR_FAKTUR" },
                    ].find((item) => item.value === selectedJenisPenugasan) || null}
                    onChange={(selected) => {
                      setSelectedJenisPenugasan(selected?.value || "");
                      setSelectedPetugas("");
                    }}
                    placeholder="Pilih jenis penugasan..."
                    styles={filterSelectStyles}
                  />
                </div>
              )}
              <div className="mb-5">
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Pilih Petugas
                </label>
                <Select
                  options={petugasOptions}
                  value={petugasOptions.find(
                    (item) => String(item.value) === String(selectedPetugas)
                  ) || null}
                  onChange={(selected) =>
                    setSelectedPetugas(selected?.value || "")
                  }
                  placeholder={loadingPetugas ? "Memuat petugas..." : "Pilih petugas..."}
                  isLoading={loadingPetugas}
                  isDisabled={loadingPetugas || (selectedAction === "CETAK_TANDA_TERIMA" && !selectedJenisPenugasan)}
                  noOptionsMessage={() => "Tidak ada petugas untuk cabang yang dipilih"}
                  styles={filterSelectStyles}
                />
              </div>
              {selectedPetugas && (
                <div className="rounded-xl bg-green-50 border border-green-100 p-4 flex items-center gap-3 mb-5">
                  <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-sm">
                    <FaUser className="text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Petugas terpilih</p>
                    <p className="font-semibold text-gray-700">
                      {petugasOptions.find(
                        (item) => String(item.value) === String(selectedPetugas)
                      )?.nama}
                    </p>
                    <p className="text-xs text-gray-400">
                      {selectedPetugas}
                    </p>
                  </div>
                </div>
              )}
              <div>
                <div className="flex items-center justify-between gap-3 mb-2">
                  <p className="text-sm font-semibold text-gray-700">
                    {selectedAction === "TUKAR_FAKTUR"
                      ? "Faktur untuk Tukar Faktur"
                      : selectedAction === "tukar_faktur_penagihan"
                        ? "Faktur untuk Tukar Faktur & Penagihan"
                        : selectedAction === "CETAK_TANDA_TERIMA"
                          ? "Faktur dalam Tanda Terima"
                          : "Faktur untuk Penagihan"}
                  </p>
                  <span className="text-xs font-semibold text-primary bg-blue-50 px-2.5 py-1 rounded-full">
                    {selectedIds.length} Faktur
                  </span>
                </div>
                <div className="border border-gray-200 rounded-xl overflow-hidden">
                  <div className="max-h-[260px] overflow-y-auto">
                    {selectedRows.map((item) => (
                      <div
                        key={getId(item)}
                        className="flex items-center justify-between gap-3 px-4 py-3 border-b last:border-b-0 hover:bg-blue-50"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-primary text-sm truncate">
                            {item.no_faktur}
                          </p>
                          <p className="text-xs text-gray-500 truncate mt-0.5">
                            {item.nama_customer}
                          </p>
                          <p className="text-[11px] text-gray-400 mt-0.5">
                            Document Date: {formatDate(item.document_date)}
                          </p>
                        </div>
                        <FaFileInvoiceDollar className="text-gray-300 shrink-0" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="border-t bg-gray-50 px-4 sm:px-5 py-4 flex flex-col-reverse sm:flex-row justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={closeAssignment}
                className="w-full sm:w-auto px-5 py-2.5 rounded-full border border-gray-300 bg-white text-gray-600 text-sm font-semibold hover:bg-gray-100"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={
                  !selectedPetugas ||
                  loading ||
                  (selectedAction === "CETAK_TANDA_TERIMA" && !selectedJenisPenugasan)
                }
                onClick={
                  selectedAction === "CETAK_TANDA_TERIMA"
                    ? handlePrintTandaTerima
                    : handleAssignment
                }
                className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-primary text-white text-sm font-semibold hover:opacity-90 shadow-md disabled:bg-gray-300 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
              >
                {selectedAction === "TUKAR_FAKTUR" ? (
                  <FaExchangeAlt />
                ) : selectedAction === "tukar_faktur_penagihan" ? (
                  <span className="flex items-center gap-1"><FaExchangeAlt /><FaRoute /></span>
                ) : selectedAction === "CETAK_TANDA_TERIMA" ? (
                  <FaPrint />
                ) : (
                  <FaRoute />
                )}
                {selectedAction === "TUKAR_FAKTUR"
                  ? "Tugaskan Tukar Faktur"
                  : selectedAction === "tukar_faktur_penagihan"
                    ? "Tugaskan Tukar Faktur & Penagihan"
                    : selectedAction === "CETAK_TANDA_TERIMA"
                      ? "Cetak"
                      : "Tugaskan Penagihan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default TablePenugasanFaktur;