import hashlib
import math
import os
from datetime import datetime
from typing import Dict, Any, List, Optional, Tuple

from app.db.database import db
from app.services.weather_service import weather_service


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Great-circle distance between two WGS84 coordinates in kilometers."""
    r = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return round(r * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a)), 3)


def _dms_to_decimal(dms, ref: str) -> Optional[float]:
    try:
        def _val(x):
            return float(x[0]) / float(x[1]) if isinstance(x, tuple) else float(x)
        deg = _val(dms[0])
        mins = _val(dms[1])
        secs = _val(dms[2])
        dec = deg + mins / 60.0 + secs / 3600.0
        if ref in ("S", "W"):
            dec = -dec
        return round(dec, 6)
    except Exception:
        return None


def extract_exif_gps(image_path: Optional[str]) -> Dict[str, Any]:
    """Extracts EXIF GPS coordinates and camera timestamp from a JPEG image if present."""
    if not image_path or not os.path.exists(image_path):
        return {"has_exif_gps": False}
    try:
        from PIL import Image
        from PIL.ExifTags import TAGS, GPSTAGS

        with Image.open(image_path) as img:
            exif = img._getexif()
            if not exif:
                return {"has_exif_gps": False}
            gps_info = {}
            dt_original = None
            camera_make = None
            for tag_id, value in exif.items():
                tag = TAGS.get(tag_id, tag_id)
                if tag == "DateTimeOriginal":
                    dt_original = str(value)
                elif tag == "Make":
                    camera_make = str(value)
                elif tag == "GPSInfo" and isinstance(value, dict):
                    for g_id, g_val in value.items():
                        gps_info[GPSTAGS.get(g_id, g_id)] = g_val

            lat = _dms_to_decimal(gps_info.get("GPSLatitude"), gps_info.get("GPSLatitudeRef", "N")) if "GPSLatitude" in gps_info else None
            lon = _dms_to_decimal(gps_info.get("GPSLongitude"), gps_info.get("GPSLongitudeRef", "E")) if "GPSLongitude" in gps_info else None
            if lat is not None and lon is not None:
                return {
                    "has_exif_gps": True,
                    "exif_lat": lat,
                    "exif_lon": lon,
                    "exif_timestamp": dt_original,
                    "camera_make": camera_make,
                }
            return {"has_exif_gps": False, "exif_timestamp": dt_original, "camera_make": camera_make}
    except Exception:
        return {"has_exif_gps": False}


class GeoVerificationService:
    """
    Hybrid Anti-Spoofing Geo-Verification Engine (Farmer -> Admin).
    Cross-checks Browser GPS, EXIF GPS, Cadastral Parcel Centroid,
    Satellite/Weather Cloud Drift, and Multi-Angle / 360-degree photo evidence.
    """

    def __init__(self):
        self.submissions: List[Dict[str, Any]] = [
            {
                "submission_id": "GV-1001",
                "survey_number": "1342",
                "farmer_name_masked": "R. K****",
                "village": "Sivagiri",
                "district": "Tenkasi",
                "crop_name": "Coconut",
                "capture_mode": "360_MULTI_ANGLE",
                "photo_count": 4,
                "image_urls": ["/samples/sample_coconut.jpg"],
                "cadastral_lat": 9.24637,
                "cadastral_lon": 77.3798,
                "reported_lat": 9.24651,
                "reported_lon": 77.37992,
                "exif_lat": 9.24648,
                "exif_lon": 77.37989,
                "gps_accuracy_m": 6.5,
                "distance_km": 0.02,
                "exif_distance_km": 0.016,
                "weather_condition": "Partly cloudy (28% cloud cover)",
                "poor_weather_drift": False,
                "trust_score": 97,
                "verdict": "AUTHENTIC_VERIFIED",
                "status": "Verified",
                "checks": [
                    {"name": "Cadastral Centroid Match", "passed": True, "detail": "0.02 km from Survey #1342 boundary (within 50m)"},
                    {"name": "EXIF vs Browser GPS", "passed": True, "detail": "EXIF & GPS match within 16m"},
                    {"name": "Satellite / Weather Check", "passed": True, "detail": "Clear GPS lock (28% cloud cover)"},
                    {"name": "Multi-Angle / 360° Coverage", "passed": True, "detail": "4 directional angles verified"}
                ],
                "submitted_at": "2026-11-29 09:40:12",
                "admin_notes": "Verified authentic Sivagiri parcel."
            },
            {
                "submission_id": "GV-1002",
                "survey_number": "1476",
                "farmer_name_masked": "S. M****",
                "village": "Gobichettipalayam",
                "district": "Erode",
                "crop_name": "Rice (Paddy)",
                "capture_mode": "SINGLE_PHOTO",
                "photo_count": 1,
                "image_urls": ["/samples/sample_paddy_tillering.jpg"],
                "cadastral_lat": 11.454,
                "cadastral_lon": 77.442,
                "reported_lat": 13.0827,
                "reported_lon": 80.2707,
                "exif_lat": 11.4542,
                "exif_lon": 77.4423,
                "gps_accuracy_m": 12.0,
                "distance_km": 354.6,
                "exif_distance_km": 354.5,
                "weather_condition": "Clear sky (12% cloud cover)",
                "poor_weather_drift": False,
                "trust_score": 14,
                "verdict": "SPOOF_DETECTED",
                "status": "Flagged (Spoof Alert)",
                "checks": [
                    {"name": "Cadastral Centroid Match", "passed": False, "detail": "354.6 km mismatch — Device GPS in Chennai vs Survey in Erode"},
                    {"name": "EXIF vs Browser GPS", "passed": False, "detail": "EXIF coordinates (Erode) conflict with Device GPS (Chennai)"},
                    {"name": "Satellite / Weather Check", "passed": True, "detail": "Clear sky — mismatch is not weather-induced"},
                    {"name": "Multi-Angle / 360° Coverage", "passed": False, "detail": "Single photo only — 360° multi-angle missing"}
                ],
                "submitted_at": "2026-11-29 10:15:44",
                "admin_notes": "Potential GPS spoofing or forwarded photo from Chennai."
            },
            {
                "submission_id": "GV-1003",
                "survey_number": "870",
                "farmer_name_masked": "K. A****",
                "village": "Sivagiri",
                "district": "Tenkasi",
                "crop_name": "Banana",
                "capture_mode": "SINGLE_PHOTO",
                "photo_count": 1,
                "image_urls": ["/samples/sample_banana.jpg"],
                "cadastral_lat": 9.2512,
                "cadastral_lon": 77.3845,
                "reported_lat": 9.2598,
                "reported_lon": 77.3911,
                "exif_lat": None,
                "exif_lon": None,
                "gps_accuracy_m": 145.0,
                "distance_km": 1.2,
                "exif_distance_km": None,
                "weather_condition": "Heavy overcast & rain (92% cloud cover)",
                "poor_weather_drift": True,
                "trust_score": 58,
                "verdict": "NEEDS_360_RECAPTURE",
                "status": "360° Recapture Requested",
                "checks": [
                    {"name": "Cadastral Centroid Match", "passed": False, "detail": "1.2 km offset with weak GPS accuracy (±145m)"},
                    {"name": "EXIF vs Browser GPS", "passed": False, "detail": "EXIF GPS stripped by messaging/compression"},
                    {"name": "Satellite / Weather Check", "passed": False, "detail": "92% cloud cover / rain multipath drift detected"},
                    {"name": "Multi-Angle / 360° Coverage", "passed": False, "detail": "Needs 360° / 4-direction recapture with boundary landmarks"}
                ],
                "submitted_at": "2026-11-29 10:52:09",
                "admin_notes": "Weather-induced GPS drift; requested 360° panorama."
            }
        ]
        self._seen_hashes = set()

    def submit_verification(
        self,
        survey_number: str,
        reported_lat: float,
        reported_lon: float,
        gps_accuracy_m: float = 15.0,
        capture_mode: str = "SINGLE_PHOTO",
        photo_count: int = 1,
        image_path: Optional[str] = None,
        image_url: Optional[str] = None,
        exif_lat: Optional[float] = None,
        exif_lon: Optional[float] = None,
        crop_name: Optional[str] = None,
        farmer_name: str = "R. Kavinkumar",
    ) -> Dict[str, Any]:
        parcel = db.get_parcel(survey_number)
        cadastral_lat = parcel.latitude if parcel else 9.24637
        cadastral_lon = parcel.longitude if parcel else 77.3798
        village = parcel.village_name if parcel else "Sivagiri"
        district = parcel.district if parcel else "Tenkasi"
        resolved_crop = crop_name or (parcel.recorded_crop if parcel else "Rice (Paddy)")

        # 1. Extract EXIF if file exists on disk and not passed from client
        exif_meta = extract_exif_gps(image_path)
        if exif_lat is None and exif_meta.get("has_exif_gps"):
            exif_lat = exif_meta.get("exif_lat")
            exif_lon = exif_meta.get("exif_lon")

        # 2. Haversine checks
        dist_km = haversine_km(reported_lat, reported_lon, cadastral_lat, cadastral_lon)
        exif_dist_km = (
            haversine_km(reported_lat, reported_lon, exif_lat, exif_lon)
            if exif_lat is not None and exif_lon is not None
            else None
        )

        # 3. Weather / Satellite multipath check
        w = weather_service.get_weather(cadastral_lat, cadastral_lon)
        hum = getattr(w, "humidity", 70) if w else 70
        precip = getattr(w, "precipitation_mm", 0.0) if w else 0.0
        cond = getattr(w, "weather_condition", "Partly cloudy") if w else "Partly cloudy"
        poor_weather = precip > 1.0 or "rain" in cond.lower() or "storm" in cond.lower() or gps_accuracy_m > 80

        # 4. Compute Hybrid Trust Score (0-100)
        score = 100
        checks = []

        if dist_km <= 0.5:
            checks.append({"name": "Cadastral Centroid Match", "passed": True, "detail": f"{dist_km} km from Survey #{survey_number} centroid"})
        elif dist_km <= 2.5 and poor_weather:
            score -= 30
            checks.append({"name": "Cadastral Centroid Match", "passed": False, "detail": f"{dist_km} km offset during poor weather / weak GPS (±{int(gps_accuracy_m)}m)"})
        else:
            score -= 65
            checks.append({"name": "Cadastral Centroid Match", "passed": False, "detail": f"{dist_km} km mismatch from Survey #{survey_number} ({village}, {district})"})

        if exif_dist_km is not None:
            if exif_dist_km <= 0.5:
                checks.append({"name": "EXIF vs Browser GPS", "passed": True, "detail": f"EXIF & Browser GPS match ({exif_dist_km} km)"})
            else:
                score -= 25
                checks.append({"name": "EXIF vs Browser GPS", "passed": False, "detail": f"EXIF GPS differs from Browser GPS by {exif_dist_km} km"})
        else:
            score -= 8
            checks.append({"name": "EXIF vs Browser GPS", "passed": False, "detail": "No EXIF GPS metadata embedded (relies on live Browser GPS)"})

        if poor_weather:
            score -= 10
            checks.append({"name": "Satellite / Weather Check", "passed": False, "detail": f"{cond}, humidity {hum}% — GPS multipath drift possible"})
        else:
            checks.append({"name": "Satellite / Weather Check", "passed": True, "detail": f"{cond} — clean satellite lock (±{int(gps_accuracy_m)}m)"})

        is_multi_angle = capture_mode == "360_MULTI_ANGLE" or photo_count >= 2
        if is_multi_angle:
            score = min(100, score + 8)
            checks.append({"name": "Multi-Angle / 360° Coverage", "passed": True, "detail": f"{photo_count} directional/360° frames attached"})
        else:
            checks.append({"name": "Multi-Angle / 360° Coverage", "passed": False, "detail": "Single frame only (360° recommended if offset > 500m)"})

        score = max(5, min(99, score))
        if dist_km > 5.0:
            verdict = "SPOOF_DETECTED"
            status = "Flagged (Spoof Alert)"
        elif score >= 75 and dist_km <= 0.5:
            verdict = "AUTHENTIC_VERIFIED"
            status = "Pending Admin Review"
        else:
            verdict = "NEEDS_360_RECAPTURE"
            status = "360° Recapture Recommended"

        # Mask farmer name for DPDP Act compliance
        parts = farmer_name.strip().split()
        masked = f"{parts[0][0]}. {parts[-1][0]}****" if len(parts) > 1 else f"{farmer_name[:2]}****"

        sub = {
            "submission_id": f"GV-{1004 + len(self.submissions)}",
            "survey_number": str(survey_number),
            "farmer_name_masked": masked,
            "village": village,
            "district": district,
            "crop_name": resolved_crop,
            "capture_mode": capture_mode,
            "photo_count": photo_count,
            "image_urls": [image_url or "/samples/sample_paddy_tillering.jpg"],
            "cadastral_lat": round(cadastral_lat, 5),
            "cadastral_lon": round(cadastral_lon, 5),
            "reported_lat": round(reported_lat, 5),
            "reported_lon": round(reported_lon, 5),
            "exif_lat": exif_lat,
            "exif_lon": exif_lon,
            "gps_accuracy_m": gps_accuracy_m,
            "distance_km": dist_km,
            "exif_distance_km": exif_dist_km,
            "weather_condition": cond,
            "poor_weather_drift": poor_weather,
            "trust_score": score,
            "verdict": verdict,
            "status": status,
            "checks": checks,
            "submitted_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "admin_notes": ""
        }
        self.submissions.insert(0, sub)
        return sub

    def list_submissions(self) -> List[Dict[str, Any]]:
        return self.submissions

    def review_submission(self, submission_id: str, action: str, notes: str = "") -> Optional[Dict[str, Any]]:
        for sub in self.submissions:
            if sub["submission_id"] == submission_id:
                if action == "VERIFY":
                    sub["status"] = "Verified"
                    sub["verdict"] = "AUTHENTIC_VERIFIED"
                elif action == "REJECT_SPOOF":
                    sub["status"] = "Rejected (Spoof Detected)"
                    sub["verdict"] = "SPOOF_DETECTED"
                elif action == "REQUEST_360":
                    sub["status"] = "360° Recapture Requested"
                    sub["verdict"] = "NEEDS_360_RECAPTURE"
                if notes:
                    sub["admin_notes"] = notes
                return sub
        return None


geo_verification_service = GeoVerificationService()
