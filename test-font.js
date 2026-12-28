const f = new FontFace("test", "url(data:text/plain;base64,SGVsbG8gV29ybGQ=)");
f.load().then(() => console.log("Success")).catch((e) => console.log("Failed:", e.message));
