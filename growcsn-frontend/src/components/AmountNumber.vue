<template>
    <div class="amount-number">
        <span>{{amountFormatted.split('.')[0]}}</span><span v-if="amountFormatted.split('.').length > 1" class="fraction">.{{amountFormatted.split('.')[1]}}</span>
    </div>
</template>

<script>
    export default {
        name: 'AmountNumber',
        props: ['amount'],
        data() {
            return {
                amountInterval: null,
                amountCurrent: 0
            }
        },
        computed: {
            amountFormatted() {
                return this.$formatAmount(this.amountCurrent);
            }
        },
        watch: {
            'amount': {
                handler() {
                    clearInterval(this.amountInterval);

                    const step = Math.floor(this.amount - this.amountCurrent) / 60;
                    this.amountInterval = setInterval(() => { 
                        this.amountCurrent = Math.floor(this.amountCurrent + step);
                        
                        if((step >= 0 && this.amountCurrent >= this.amount) || (step <= 0 && this.amountCurrent <= this.amount)) {
                            clearInterval(this.amountInterval); 
                            this.amountCurrent = this.amount;
                        }
                     }, 1000 / 60);
                }
            }
        },
        mounted() {
            this.amountCurrent = this.amount;
        }
    }
</script>

<style scoped>
    .amount-number {
        font-size: 12px;
        font-weight: 600;
        color: #c1c1c1;
    }

    .amount-number span {
        font-size: 16px;
        font-weight: 800;
        color: #ffffff;
    }

    .amount-number span.fraction {
        font-size: 12px;
        font-weight: 600;
        color: #c1c1c1;
    }

    @media only screen and (max-width: 1175px) {

        .amount-number {
            font-size: 10px;
        }

        .amount-number span {
            font-size: 14px;
        }
    }
</style>