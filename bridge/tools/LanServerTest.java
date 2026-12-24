import de.roomdeck.bridge.LanServer;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;

/**
 * Desktop JVM test for the Studio WLAN server (LanServer.java): design JSON, images, CORS,
 * path safety and wrong methods. args: tempDir startPort
 */
public final class LanServerTest {
    private static int failed = 0;

    private static void check(String name, boolean ok) {
        System.out.println((ok ? "PASS " : "FAIL ") + name);
        if (!ok) failed++;
    }

    private static final class Res {
        int code;
        String type = "";
        String cors = "";
        byte[] body = new byte[0];
        String text() { return new String(body, StandardCharsets.UTF_8); }
    }

    private static Res request(String method, int port, String path) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL("http://127.0.0.1:" + port + path).openConnection();
        c.setConnectTimeout(4000);
        c.setReadTimeout(4000);
        c.setRequestMethod(method);
        c.setUseCaches(false);
        if (method.equals("POST")) {
            c.setDoOutput(true);
            c.setFixedLengthStreamingMode(0);
            OutputStream o = c.getOutputStream();
            o.close();
        }
        Res r = new Res();
        r.code = c.getResponseCode();
        r.type = String.valueOf(c.getContentType());
        r.cors = String.valueOf(c.getHeaderField("Access-Control-Allow-Origin"));
        InputStream in = r.code < 400 ? c.getInputStream() : c.getErrorStream();
        if (in != null) {
            ByteArrayOutputStream b = new ByteArrayOutputStream();
            byte[] buf = new byte[2048];
            int n;
            while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
            in.close();
            r.body = b.toByteArray();
        }
        c.disconnect();
        return r;
    }

    public static void main(String[] args) throws Exception {
        File dir = new File(args[0]);
        dir.mkdirs();
        int startPort = Integer.parseInt(args[1]);

        byte[] jpg = new byte[]{(byte) 0xFF, (byte) 0xD8, 1, 2, 3, 4, (byte) 0xFF, (byte) 0xD9};
        Files.write(new File(dir, "bg-test.jpg").toPath(), jpg);
        Files.write(new File(dir, "icon-test.png").toPath(), new byte[]{8, 9, 10});

        final String[] design = {"{\"v\":1,\"bg\":\"img/bg-test.jpg\",\"tiles\":[]}"};
        boolean started = LanServer.start(dir, startPort, new LanServer.DesignProvider() {
            public String designJson() { return design[0]; }
        });
        check("server starts", started && LanServer.isRunning() && LanServer.port() > 0);
        int port = LanServer.port();
        check("second start keeps port", LanServer.start(dir, startPort, null) && LanServer.port() == port);

        Res ping = request("GET", port, "/ping");
        check("ping 200 + text", ping.code == 200 && ping.text().equals("RoomDeck Studio") && ping.type.startsWith("text/plain"));
        check("CORS header on ping", "*".equals(ping.cors));

        Res d1 = request("GET", port, "/design");
        check("design 200 + json", d1.code == 200 && d1.type.startsWith("application/json") && d1.text().contains("img/bg-test.jpg"));
        design[0] = "{\"v\":1,\"bg\":\"preset:ocean\",\"tiles\":[]}";
        Res d2 = request("GET", port, "/design?v=12345");
        check("design is live + query ignored", d2.code == 200 && d2.text().contains("preset:ocean"));
        check("design CORS header", "*".equals(d2.cors));

        Res img = request("GET", port, "/img/bg-test.jpg");
        boolean same = img.code == 200 && img.body.length == jpg.length;
        if (same) for (int i = 0; i < jpg.length; i++) if (img.body[i] != jpg[i]) same = false;
        check("image bytes + image/jpeg", same && img.type.startsWith("image/jpeg") && "*".equals(img.cors));
        Res png = request("GET", port, "/img/icon-test.png");
        check("png mime", png.code == 200 && png.type.startsWith("image/png") && png.body.length == 3);

        check("missing image 404", request("GET", port, "/img/nope.jpg").code == 404);
        check("path traversal 404", request("GET", port, "/img/..%2F..%2Fsecret.jpg").code == 404);
        check("unknown path 404", request("GET", port, "/geheim").code == 404);
        check("POST rejected 405", request("POST", port, "/design").code == 405);

        System.out.println(failed == 0 ? "ALL OK" : failed + " FAILED");
        if (failed != 0) System.exit(1);
    }
}
