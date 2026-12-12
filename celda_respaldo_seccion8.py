# Celda NUEVA para pegar en el notebook 02, justo DESPUÉS de la celda 56 (evaluar_revelacion) y antes de la 57.
# Imprime las cifras que el guion dice en voz alta y que la celda 56 no muestra. No reentrena nada.
# Usa variables que ya existen cuando el notebook corrió: REVELACION, ERR, FINAL, o_dic, np, pd.
r = REVELACION
v = r.dropna(subset=["y"]).copy()
v["abs_mod"] = (v.pm25_pred - v.y).abs()
v["abs_per"] = (v.persistencia - v.y).abs()
v["abs_mm"] = (v.media_movil_7d - v.y).abs()

print("Valor real observado por estación y día [µg/m³]")
print(v.pivot(index="estacion", columns="fecha", values="y").round(2))

print("\nMAE por estación: modelo, persistencia y media móvil 7d")
por_est = v.groupby("estacion")[["abs_mod", "abs_per", "abs_mm"]].mean()
print(por_est.round(2))

print("\nMAE relativo (MAE del modelo / media de PM2.5 de los últimos 12 meses, celda 21)")
media12 = pd.Series({"Carvajal - Sevillana": 21.57, "Kennedy": 15.75, "Puente Aranda": 8.68, "Usaquen": 6.36})
print((por_est.abs_mod / media12).round(2))

top2 = v.nlargest(2, "abs_mod")
print(f"\nLos 2 mayores errores suman {top2.abs_mod.sum():.1f} de {v.abs_mod.sum():.1f} "
      f"({top2.abs_mod.sum() / v.abs_mod.sum():.0%} del error total):")
print(top2[["estacion", "fecha", "pm25_pred", "y", "abs_mod"]].round(2))

print("\nPuntos fuera del intervalo q10–q90:")
print(v[~v.dentro_80][["estacion", "fecha", "q10", "pm25_pred", "q90", "y"]].round(2))
print("\nCobertura por día (dentro / total):")
print(v.groupby("fecha").dentro_80.agg(dentro="sum", total="count"))

horario = pd.read_csv("rmcab_horario.csv", parse_dates=["fecha_hora"])
k = horario[(horario.estacion_id == 9) & (horario.fecha_hora >= "2026-12-07") & (horario.fecha_hora < "2026-12-10")]
print(f"\nKennedy 7–9 dic: máximo horario {k.pm25.max()} µg/m³ el {k.loc[k.pm25.idxmax(), 'fecha_hora']}")

e = ERR[FINAL]
print("\nForma de ERR[FINAL]:", e.shape, "(el primer eje debe ser el de orígenes)")
print("MAE del modelo en diciembre de 2025 (orígenes 30-nov a 20-dic):", round(float(np.nanmean(e[o_dic])), 2),
      "| media móvil 7d: 6.25 (celda 31)")
