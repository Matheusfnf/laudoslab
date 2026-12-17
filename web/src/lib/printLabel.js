// Etiqueta do lote de produção, usada tanto no Kanban da Produção quanto na
// busca de lotes em Relatórios. Fica aqui para não duplicar o HTML em dois lugares.

const formatDateForDisplay = (dateString) => {
    if (!dateString) return ''
    const [year, month, day] = String(dateString).split('-')
    return `${day}/${month}/${year}`
}

// Volume sugerido: meio de cultura vai em bombona de 10 L, o resto em 5 L.
export const defaultVolumeForBatch = (batch, catalogProducts = []) => {
    const catalogItem = catalogProducts.find(c => c.name === batch?.productName)
    const category = batch?.productCategory || catalogItem?.category || 'cepa'
    return category === 'meio_cultura' ? 10 : 5
}

// Título impresso, por classe do produto. A classe do lote vem do item do
// pedido; o catálogo é só o fallback.
const labelTitle = (batch, catalogItem) => {
    const category = batch?.productCategory || catalogItem?.category || 'cepa'
    const prefix = category === 'meio_cultura' ? 'MEIO DE CULTURA'
        : category === 'extrato_alho' ? 'EXTRATO DE ALHO'
            : 'ATIVADOR'

    return catalogItem && catalogItem.acronym
        ? `${prefix} ${catalogItem.acronym}`
        : batch?.productName || ''
}

// Escapa o que vai interpolado no HTML da etiqueta. São dados do próprio banco,
// mas um nome de produto com < ou & quebraria a marcação.
const esc = (value) => String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

export const printBatchLabel = (batch, catalogProducts = [], volumeLiters) => {
    const printWindow = window.open('', '', 'width=800,height=600')
    if (!printWindow) {
        alert("Por favor, permita pop-ups para imprimir a etiqueta.")
        return false
    }

    const catalogItem = catalogProducts.find(c => c.name === batch.productName)
    const titleText = labelTitle(batch, catalogItem)

    const litros = volumeLiters || defaultVolumeForBatch(batch, catalogProducts)
    const volumeText = `Volume: ${litros} Litros`

    const htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Etiqueta ${esc(batch.batchNumber)}</title>
                <style>
                    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap');
                    body {
                        font-family: 'Inter', sans-serif;
                        margin: 0;
                        padding: 0;
                        display: flex;
                        justify-content: center;
                        align-items: center;
                        width: 100vw;
                        height: 100vh;
                        background: #f8fafc;
                        color: #000;
                    }
                    .label-container {
                        width: 15cm;
                        height: 10cm;
                        padding: 1.5cm;
                        box-sizing: border-box;
                        display: flex;
                        flex-direction: column;
                        justify-content: space-between;
                        align-items: center;
                        text-align: center;
                        background: #fff;
                        border: 1px dashed #ccc;
                    }
                    @media print {
                        body {
                            align-items: flex-start;
                            justify-content: flex-start;
                            background: none;
                        }
                        .label-container {
                            border: none;
                            width: 100%;
                            height: 100%;
                            page-break-after: always;
                            padding: 0;
                        }
                        @page {
                            size: 15cm 10cm;
                            margin: 0;
                        }
                    }
                    .title {
                        font-size: 38px;
                        font-weight: 800;
                        text-transform: uppercase;
                        margin: 0;
                        line-height: 1.2;
                    }
                    .volume {
                        font-size: 28px;
                        font-weight: 700;
                        margin: 14px 0 16px 0;
                    }
                    .info-col {
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        gap: 12px;
                        font-size: 20px;
                        width: 100%;
                        margin-bottom: 20px;
                    }
                    .info-item {
                        display: flex;
                        align-items: center;
                        justify-content: center;
                    }
                    .info-bold {
                        font-weight: 800;
                        margin-left: 10px;
                        font-size: 22px;
                    }
                    .conservation {
                        font-size: 16px;
                        font-weight: 700;
                        margin-bottom: 12px;
                        text-transform: uppercase;
                    }
                    .agite {
                        font-size: 16px;
                        font-weight: 800;
                        text-transform: uppercase;
                    }
                    .logo-container {
                        display: flex;
                        justify-content: center;
                        align-items: center;
                        width: 100%;
                        margin-top: 10px;
                    }
                    .logo-img {
                        height: 60px;
                        object-fit: contain;
                    }
                </style>
            </head>
            <body>
                <div class="label-container">
                    <div>
                        <div class="title">${esc(titleText)}</div>
                        <div class="volume">${volumeText}</div>
                    </div>

                    <div class="info-col">
                        <div class="info-item">Lote: <span class="info-bold">${esc(batch.batchNumber)}</span></div>
                        <div class="info-item">Fab: <span class="info-bold">${formatDateForDisplay(batch.manufactureDate)}</span></div>
                        <div class="info-item">Val: <span class="info-bold">${formatDateForDisplay(batch.expirationDate)}</span></div>
                    </div>

                    <div>
                        <div class="conservation">CONSERVAÇÃO: MANTER REFRIGERADO.</div>
                        <div class="agite">AGITE BEM ANTES DE USAR.</div>
                    </div>

                    <div class="logo-container">
                        <img src="${window.location.origin}/logos/Logo proativa vetorizado.svg" class="logo-img" alt="Proativa Lab Logo" onerror="this.style.display='none'"/>
                    </div>
                </div>
                <script>
                    window.onload = () => {
                        window.print();
                    };
                </script>
            </body>
            </html>
        `

    printWindow.document.open()
    printWindow.document.write(htmlContent)
    printWindow.document.close()
    return true
}
