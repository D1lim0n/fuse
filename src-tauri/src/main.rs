#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    // Без манифеста (GNU-toolchain) Windows считает окно DPI-независимым — включаем вручную.
    #[cfg(windows)]
    unsafe {
        #[link(name = "user32")]
        extern "system" {
            fn SetProcessDpiAwarenessContext(ctx: isize) -> i32;
        }
        // DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2
        SetProcessDpiAwarenessContext(-4);
    }
    fuse_lib::run()
}
