/** Decodifica uma polyline com 6 casas decimais (formato do Valhalla) em [lat, lon]. */
export function decodificarPolyline(texto: string, precisao = 6): [number, number][] {
  const fator = 10 ** precisao;
  const pontos: [number, number][] = [];
  let i = 0;
  let lat = 0;
  let lon = 0;
  while (i < texto.length) {
    for (const eixo of [0, 1]) {
      let resultado = 0;
      let deslocamento = 0;
      let byte: number;
      do {
        byte = texto.charCodeAt(i++) - 63;
        resultado |= (byte & 0x1f) << deslocamento;
        deslocamento += 5;
      } while (byte >= 0x20);
      const delta = resultado & 1 ? ~(resultado >> 1) : resultado >> 1;
      if (eixo === 0) lat += delta;
      else lon += delta;
    }
    pontos.push([lat / fator, lon / fator]);
  }
  return pontos;
}

/** Codifica [lat, lon] em polyline (6 casas decimais, formato do Valhalla). */
export function codificarPolyline(pontos: [number, number][], precisao = 6): string {
  const fator = 10 ** precisao;
  let saida = "";
  let latAnt = 0;
  let lonAnt = 0;
  const num = (v: number) => {
    let s = v < 0 ? ~(v << 1) : v << 1;
    let r = "";
    while (s >= 0x20) {
      r += String.fromCharCode((0x20 | (s & 0x1f)) + 63);
      s >>= 5;
    }
    return r + String.fromCharCode(s + 63);
  };
  for (const [la, lo] of pontos) {
    const lat = Math.round(la * fator);
    const lon = Math.round(lo * fator);
    saida += num(lat - latAnt) + num(lon - lonAnt);
    latAnt = lat;
    lonAnt = lon;
  }
  return saida;
}
