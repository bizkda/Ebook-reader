// Tells the frontend how this copy of the app was installed, so the update
// toast can decide whether in-app installation is supported.
//
// Values: "appimage" | "deb" | "rpm" | "windows" | "macos" | "source" | "mobile"
#[tauri::command]
pub fn get_install_channel() -> String {
    #[cfg(desktop)]
    {
        use tauri::utils::config::BundleType;

        match tauri::utils::platform::bundle_type() {
            Some(BundleType::AppImage) => "appimage",
            Some(BundleType::Deb) => "deb",
            Some(BundleType::Rpm) => "rpm",
            Some(BundleType::Msi) | Some(BundleType::Nsis) => "windows",
            Some(BundleType::App) | Some(BundleType::Dmg) => "macos",
            // A plain `--no-bundle` / source build (e.g. install.sh): the
            // updater has no installer package it can safely replace.
            None => "source",
        }
        .to_string()
    }

    #[cfg(not(desktop))]
    {
        "mobile".to_string()
    }
}
