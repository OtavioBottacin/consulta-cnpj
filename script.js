document.addEventListener('DOMContentLoaded', () => {
    const cnpjInput = document.getElementById('cnpj-input');
    const searchForm = document.getElementById('search-form');
    const btnText = document.getElementById('btn-text');
    const btnSpinner = document.getElementById('btn-spinner');
    const searchBtn = document.getElementById('search-btn');
    const resultsContainer = document.getElementById('results-container');

    cnpjInput.addEventListener('input', (e) => {
        let v = e.target.value.replace(/\D/g, ''); // Remove tudo que não for dígito
        if (v.length > 14) v = v.slice(0, 14); // Limita a 14 dígitos
        
        let masked = v;
        if (v.length > 12) {
            masked = v.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2}).*/, '$1.$2.$3/$4-$5');
        } else if (v.length > 8) {
            masked = v.replace(/^(\d{2})(\d{3})(\d{3})(\d{1,4}).*/, '$1.$2.$3/$4');
        } else if (v.length > 5) {
            masked = v.replace(/^(\d{2})(\d{3})(\d{1,3}).*/, '$1.$2.$3');
        } else if (v.length > 2) {
            masked = v.replace(/^(\d{2})(\d{1,3}).*/, '$1.$2');
        }
        
        e.target.value = masked;
    });

    searchForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const cnpjButtonValue = cnpjInput.value;
        const cnpjClean = cnpjButtonValue.replace(/\D/g, '');

        if (cnpjClean.length !== 14) {
            showToast('Por favor, insira um CNPJ válido com 14 dígitos.', 'warning');
            return;
        }

        setLoading(true);
        resultsContainer.classList.add('hidden');
        resultsContainer.classList.remove('opacity-100');

        try {
            const response = await fetch(`https://publica.cnpj.ws/cnpj/${cnpjClean}`);
            
            if (response.status === 429) {
                showToast('Limite de consultas atingido. Aguarde 1 minuto e tente novamente.', 'warning');
                return;
            }

            if (response.status === 404) {
                showToast('CNPJ não encontrado, verifique a numeração.', 'error');
                return;
            }

            if (!response.ok) {
                showToast('Erro ao buscar dados, CNPJ inválido. Verifique e tente novamente.', 'error');
                return;
            }

            const data = await response.json();
            renderData(data);
            showToast('Consulta realizada com sucesso!', 'success');
        } catch (error) {
            showToast('Erro de conexão. Verifique sua internet.', 'error');
        } finally {
            setLoading(false);
        }
    });

    function setLoading(isLoading) {
        if (isLoading) {
            btnText.classList.add('hidden');
            btnSpinner.classList.remove('hidden');
            searchBtn.disabled = true;
            searchBtn.classList.add('opacity-75', 'cursor-not-allowed');
        } else {
            btnText.classList.remove('hidden');
            btnSpinner.classList.add('hidden');
            searchBtn.disabled = false;
            searchBtn.classList.remove('opacity-75', 'cursor-not-allowed');
        }
    }

    function renderData(data) {
        const estab = data.estabelecimento;
        if (!estab) return;
        
        document.getElementById('res-cnpj').textContent = formatCNPJ(estab.cnpj) || 'N/A';
        
        let ieText = 'Não habilitado / Isento';
        if (estab.inscricoes_estaduais && estab.inscricoes_estaduais.length > 0) {
            const ieObj = estab.inscricoes_estaduais[0];
            ieText = `${ieObj.inscricao_estadual || ''} - ${ieObj.estado?.sigla || ''}`;
        }
        document.getElementById('res-ie').textContent = ieText;

        document.getElementById('res-razao').textContent = data.razao_social || 'N/A';
        document.getElementById('res-fantasia').textContent = estab.nome_fantasia || 'N/A';
        document.getElementById('res-cnae').textContent = estab.atividade_principal?.descricao || 'N/A';

        const tipoLogradouro = estab.tipo_logradouro || '';
        const logradouroStr = estab.logradouro || '';
        document.getElementById('res-logradouro').textContent = `${tipoLogradouro} ${logradouroStr}`.trim() || 'N/A';
        
        document.getElementById('res-numero').textContent = estab.numero || 'S/N';
        document.getElementById('res-complemento').textContent = estab.complemento || 'N/A';
        document.getElementById('res-bairro').textContent = estab.bairro || 'N/A';
        
        const municipio = estab.cidade?.nome || 'N/A';
        const uf = estab.estado?.sigla || 'N/A';
        document.getElementById('res-municipio').textContent = `${municipio} / ${uf}`;
        
        document.getElementById('res-cep').textContent = formatCEP(estab.cep) || 'N/A';

        const situacaoBadge = document.getElementById('situacao-badge');
        const situacao = estab.situacao_cadastral || 'Desconhecida';
        situacaoBadge.textContent = situacao;
        
        situacaoBadge.className = 'px-3 py-1 rounded-full text-sm font-medium border';
        
        if (situacao.toUpperCase() === 'ATIVA') {
            situacaoBadge.classList.add('bg-green-50', 'text-green-700', 'border-green-200');
        } else if (situacao.toUpperCase() === 'BAIXADA') {
            situacaoBadge.classList.add('bg-red-50', 'text-red-700', 'border-red-200');
        } else {
            situacaoBadge.classList.add('bg-gray-100', 'text-gray-700', 'border-gray-200');
        }

        const ddd1 = estab.ddd1 || '';
        const tel1 = estab.telefone1 || '';
        let telefoneFormatado = 'N/A';
        
        if (ddd1 && tel1) {
            const telMasked = tel1.length >= 9 
                ? `${tel1.slice(0, 5)}-${tel1.slice(5)}`
                : `${tel1.slice(0, 4)}-${tel1.slice(4)}`;
            telefoneFormatado = `(${ddd1}) ${telMasked}`;
        } else if (tel1) {
            telefoneFormatado = tel1;
        }
        document.getElementById('res-telefone').textContent = telefoneFormatado;
        
        document.getElementById('res-email').textContent = estab.email ? estab.email.toLowerCase() : 'N/A';

        resultsContainer.classList.remove('hidden');
        setTimeout(() => {
            resultsContainer.classList.add('opacity-100');
        }, 50);
    }

    function formatCNPJ(cnpj) {
        if (!cnpj) return '';
        const clean = cnpj.replace(/\D/g, '');
        if (clean.length === 14) {
            return clean.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
        }
        return cnpj;
    }

    function formatCEP(cep) {
        if (!cep) return '';
        const clean = cep.replace(/\D/g, '');
        if (clean.length === 8) {
            return clean.replace(/^(\d{5})(\d{3})$/, "$1-$2");
        }
        return cep;
    }

    function showToast(message, type = 'info') {
        const toastContainer = document.getElementById('toast-container');
        const toast = document.createElement('div');
        
        let bgColor = 'bg-gray-800';
        let icon = '';

        if (type === 'error') {
            bgColor = 'bg-red-600';
            icon = `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>`;
        } else if (type === 'warning') {
            bgColor = 'bg-yellow-500';
            icon = `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>`;
        } else if (type === 'success') {
            bgColor = 'bg-green-600';
            icon = `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>`;
        }

        toast.className = `${bgColor} text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 transform transition-all duration-300 translate-y-10 opacity-0 min-w-[300px]`;
        
        toast.innerHTML = `
            ${icon}
            <span class="font-medium flex-grow">${message}</span>
            <button class="ml-2 opacity-70 hover:opacity-100 transition-opacity" onclick="this.parentElement.remove()">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
            </button>
        `;

        toastContainer.appendChild(toast);

        requestAnimationFrame(() => {
            setTimeout(() => {
                toast.classList.remove('translate-y-10', 'opacity-0');
            }, 10);
        });

        setTimeout(() => {
            if (toast.parentElement) {
                toast.classList.add('opacity-0', 'translate-y-2');
                setTimeout(() => toast.remove(), 300);
            }
        }, 5000);
    }
});
