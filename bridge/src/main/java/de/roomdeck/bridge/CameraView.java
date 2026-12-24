package de.roomdeck.bridge;

import android.hardware.Camera;

import java.util.List;

/**
 * "Kamera-Blick": one small JPEG from the phone's camera, sent to the chat as an ntfy
 * attachment. Samsung TVs give no screenshots over the network, so a camera photo of
 * the TV picture is the only way the assistant can see what is on the screen.
 */
public final class CameraView {
    private CameraView() { }

    public static byte[] grab() throws Exception {
        Camera cam = null;
        try {
            cam = Camera.open();
            if (cam == null) throw new Exception("Keine Kamera gefunden");
            Camera.Parameters p = cam.getParameters();
            if (p != null) {
                List<Camera.Size> sizes = p.getSupportedPictureSizes();
                if (sizes != null && !sizes.isEmpty()) {
                    Camera.Size best = null;
                    for (Camera.Size s : sizes) {
                        if (s.width >= 640 && s.height >= 480 && (best == null || s.width < best.width)) best = s;
                    }
                    if (best == null) best = sizes.get(0);
                    p.setPictureSize(best.width, best.height);
                }
                try { p.setJpegQuality(45); } catch (Exception ignored) { }
                cam.setParameters(p);
            }
            final byte[][] out = new byte[1][];
            final Object lock = new Object();
            cam.takePicture(null, null, new Camera.PictureCallback() {
                public void onPictureTaken(byte[] data, Camera c) {
                    synchronized (lock) { out[0] = data; lock.notifyAll(); }
                }
            });
            synchronized (lock) {
                long end = System.currentTimeMillis() + 6000;
                while (out[0] == null) {
                    long left = end - System.currentTimeMillis();
                    if (left <= 0) break;
                    lock.wait(left);
                }
            }
            if (out[0] == null) throw new Exception("Kamera antwortet nicht");
            return out[0];
        } finally {
            if (cam != null) { try { cam.release(); } catch (Exception ignored) { } }
        }
    }
}
