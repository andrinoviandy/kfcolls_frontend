import React, { useEffect, useState } from "react";

import {
  FaExchangeAlt,
  FaCheck,
} from "react-icons/fa";

import { useSelector } from "react-redux";

import { decodeData } from "global/helper/jwt";
import { getCookies } from "global/helper/cookie";
import { swal } from "global/helper/swal";
import storeSchema from "global/store";

import TableVerifikasiFakturKembali from "./components/TableVerifikasiFakturKembali";

// =====================================================
// COMPONENT
// =====================================================

const VerifikasiFakturKembali = () => {
  const { dimensionScreenW, check } = useSelector(
    (state) => state.global
  );

  // ===================================================
  // LOGIN ACCESS
  // ===================================================

  const [loginAccess, setLoginAccess] = useState();

  useEffect(() => {
    const getLoginAccess = async () => {
      try {
        const decoded = await decodeData(
          getCookies("accountAccess")
        );

        setLoginAccess(decoded);
      } catch (error) {
        console.error("Error decode accountAccess:", error);
      }
    };

    getLoginAccess();
  }, []);

  // ===================================================
  // VERIFIKASI FAKTUR KEMBALI
  // ===================================================

  const handleVerifikasiFakturKembali = async (payload) => {
    try {
      const response = await storeSchema.actions.verifikasiFakturKembali(
        payload
      );

      if (response?.status !== true) {
        throw new Error(
          response?.message || "Gagal melakukan verifikasi Faktur Kembali."
        );
      }

      return response;
    } catch (error) {
      console.error("ERROR VERIFIKASI FAKTUR KEMBALI:", error);
      throw error;
    }
  };

  // ===================================================
  // RENDER
  // ===================================================

  return (
    <div className="bg-white px-6 pt-10 pb-5 min-h-full">
      {/* HEADER */}
      <div className="flex lg:flex-row flex-col justify-between gap-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center text-orange-500 shadow-md">
            <FaExchangeAlt />
          </div>

          <div className="flex flex-col gap-0">
            <h1 className="text-xl font-bold text-gray-800">
              Verifikasi Faktur Kembali
            </h1>
            <p className="text-xs text-gray-400">
              Kelola dan verifikasi faktur yang dikembalikan.
            </p>
          </div>
        </div>
      </div>

      <hr className="my-5" />

      {/* INFO */}
      <div className="mb-5 rounded-xl border border-orange-100 bg-orange-50 px-4 py-3 flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-white text-orange-500 flex items-center justify-center shrink-0">
          <FaCheck />
        </div>

        <div>
          <p className="text-sm font-semibold text-gray-700">
            Verifikasi Faktur Kembali
          </p>
          <p className="text-xs text-gray-500 mt-0.5">
            Periksa alasan pengembalian dan data faktur, kemudian pilih Terima atau Tolak.
          </p>
        </div>
      </div>

      {/* TABLE */}
      <TableVerifikasiFakturKembali
        check={check}
        dimensionScreenW={dimensionScreenW}
        loginAccess={loginAccess}
        onVerifikasiFakturKembali={handleVerifikasiFakturKembali}
      />
    </div>
  );
};

export default VerifikasiFakturKembali;
